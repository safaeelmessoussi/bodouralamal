import { PgBoss, type WorkHandler } from 'pg-boss';

import type { PrismaClient } from '../generated/prisma/client.js';
import type { AppConfig } from '../lib/config.js';
import { purgeExpiredAuthRows } from '../repositories/audit.repository.js';
import { createOnlineClassProvider, type OnlineClassProvider } from '../lib/online-class-provider.js';
import { BUCKETS, createStorageClients } from '../lib/storage.js';
import { purgeExpired as purgeExpiredRefreshTokens } from '../services/refresh-token.service.js';
import { runMaterialization } from '../services/session-materialize.service.js';
import { ingestRecording } from '../services/session-recording-ingest.service.js';
import { reconcileRecordings } from '../services/session-recording-reconcile.service.js';
import {
  collectAbandonedUploadPage,
  collectExpiredQuarantinePage,
  quarantineSweepContinuationSingletonKey,
  uploadGcContinuationSingletonKey,
  type UploadGcPayload,
} from '../services/storage-lifecycle.service.js';
import {
  contentMigrationSingletonKey,
  enqueueConsentSafeguardingSweep,
  reevaluateSessionConsent,
} from '../services/consent-reevaluation.service.js';
import {
  purgeElapsedApplications,
  purgeElapsedRejectedRegistrations,
} from '../services/application-retention.service.js';
import { purgeExpiredEntries } from '../services/trash.service.js';
import { applyUsageRetention } from '../services/analytics.service.js';
import { refreshPlaceDatabase } from '../lib/geoip-refresh.js';
import { executeRetirement } from '../services/storage-retirement.service.js';
import {
  importLegacyRetirement,
  importLegacyRetirements,
  quarantinedObjectIsOwed,
  reconcileRetirements,
} from '../repositories/storage-retirement.repository.js';
import { JobRunnerReadiness } from './readiness.js';
import {
  enqueue,
  ensureDurableLegacyFollowup,
  JOB_QUEUES,
} from '../repositories/jobs.repository.js';

/**
 * pg-boss bootstrap and job runner (SRS TD-7, §3.1, §20 rule 1).
 *
 * pg-boss is Postgres-backed, so job state survives container restarts. **No
 * in-memory queue, `setImmediate`, unawaited promise, or ad-hoc timer may ever
 * stand in for anything in the TD-7 catalog** (§20 rule 1) — and conversely the
 * Quran coverage recalculation must never be moved *into* a job, because §4.5
 * makes it synchronous by rule.
 *
 * This runner registers only handlers that exist below. Queues required by the
 * SRS but not implemented yet remain release-readiness gaps; runtime health
 * must not pretend that a missing implementation was started.
 */

/** TD-7 job names. Registering a queue not in the catalog is a defect. */
export const QUEUES = {
  tokenPurge: 'token.purge',
  rateLimitPurge: 'ratelimit.purge',
  auditPurge: 'audit.purge',
  /**
   * §4.10a's twelve-month maximum for applications (Owner, 2026-09-04).
   * Rejected from `decided_at`, never-converted pending from `created_at`.
   * Scheduled beside the other daily purges rather than given a scheduler of
   * its own — the retention boundary is a calendar fact, not an event.
   */
  applicationRetentionPurge: 'application.retention-purge',
  /**
   * R133 §14 — a rejected registration nobody ever presses Delete on. Twelve
   * months from the recorded decision; rows decided before that column existed
   * carry no instant and are skipped rather than guessed at.
   */
  rejectedRegistrationPurge: 'registration.rejected-purge',
  /**
   * **BR-15's seven days, enforced** (Owner 2026-09-05, R133). The
   * eligibility rule and the destruction both live in `trash.service.ts`; this
   * queue is the schedule and nothing else.
   */
  trashRetentionPurge: 'trash.retention-purge',
  /**
   * §4.1a: enqueued by every `ConsentRecord` change, roster change and upload.
   * Full current-state recompute for an occurrence's resolved audience. The
   * worker closes the application read gate and durably hands any physical
   * public → private transition to `content.bucket-migrate`.
   */
  consentReevaluate: 'consent.reevaluate',
  /** Minimum TD-7 placement worker used by BR-2 safeguarding. It moves only an
   * already consent-forced canonical object from public to private. */
  contentBucketMigrate: 'content.bucket-migrate',
  /** R59.1 manual exact-coordinate retirement. Automatic `purge_after`
   * destruction remains deliberately unscheduled pending the Owner decision. */
  contentQuarantinePurge: 'content.quarantine-purge',
  /** TD-7's bounded, paginated abandoned browser-upload collector. */
  uploadGc: 'upload.gc',
  /** R170 §10 — what has waited in `quarantine/` for more than ninety days and
   *  is owed to nobody (a REPLACED file's old object) is destroyed. */
  contentQuarantineSweep: 'content.quarantine-sweep',

  /**
   * `session.materialize` (TD-7, Revision 43) — turns a Recurring Course
   * Schedule into dated `Session` rows over a rolling horizon.
   *
   * **Unlike `consent.reevaluate`, this one HAS a worker**, below: schedule
   * writes materialize inside their own transaction (TD-4.6c) so the calendar is
   * never briefly empty, and this job exists to **advance the horizon nightly**
   * and to reconcile after an edit. It is a full idempotent reconcile keyed on
   * `(schedule_id, date)`, so running it twice creates nothing and a retry is
   * always safe.
   */
  sessionMaterialize: 'session.materialize',

  /**
   * **R99 C2 — `session-recording-ingest`.**
   *
   * Enqueued by the verified provider callback inside the same transaction as
   * the status write (§16.2, §20 rule 8). Payload `{ recording_id }`, singleton
   * per recording.
   *
   * **It is a job rather than part of the callback for two reasons.** A 500 MB
   * server-side copy inside an HTTP handler holds the request open long enough
   * for a provider to time out and retry, which turns one slow import into
   * several concurrent ones. And a transient storage failure must be a *retry*
   * under TD-7's backoff rather than a recording that is lost because a webhook
   * was answered once and never again (§20 rule 1).
   *
   * **The handler is idempotent independently of the singleton key**:
   * `session_recording.educational_content_id` is `UNIQUE` and is the first
   * thing read, so a duplicate delivery, a retried job and a worker killed after
   * committing all converge on one `EducationalContent`.
   *
   * **Normative since SRS Revision 100** (2026-08-21), which added the TD-7 row
   * and nothing else. R99 authorised the pipeline (R99.13/14) without naming a
   * queue, and §20 rule 1 forbids every in-memory substitute — so C2 built this
   * and reported the omission rather than inventing a specification for itself.
   * R100 states the order below as normative: verify → server-side copy →
   * content → link → relation → **staging swept last**.
   */
  sessionRecordingIngest: 'session-recording-ingest',

  /**
   * **`session-recording-reconcile`** (SRS Revision 167 §5) — every fifteen
   * minutes: asks the provider about recordings whose callback never arrived,
   * and re-queues every import that has not succeeded, indefinitely. See
   * `reconcileRecordings`. It never deletes, and it changes a recording only
   * through the door a verified callback uses.
   */
  sessionRecordingReconcile: 'session-recording-reconcile',
  /**
   * R278 — «الإحصائيات»: two years of detail, then monthly totals (the Owner,
   * 2026-12-17); and the offline place database kept current (monthly).
   */
  analyticsRetention: 'analytics.retention',
} as const;

/** Daily, small hours local time. TZ is pinned to Africa/Casablanca (TD-11). */
const DAILY_AT_0330 = '30 3 * * *';
/** A recording stranded by a missed callback or a failed import waits at most
 *  this long for the next attempt. No zone is involved in «every quarter hour». */
const EVERY_15_MINUTES = '*/15 * * * *';

/**
 * TD-13 pins the pg-boss pool at ≤ 5 — the real concurrency risk on the 4 GB
 * VPS is pool exhaustion, and these numbers are configuration, not suggestions.
 */
const PG_BOSS_MAX_CONNECTIONS = 5;

/**
 * Docker grants the API 120 seconds (`stop_grace_period`). Stop accepting new
 * work immediately, then give pg-boss most of that window to finish an active
 * handler or durably return it to retry. The remaining 15 seconds belong to
 * HTTP close, database-pool disconnect and process exit.
 */
export const JOB_SHUTDOWN_TIMEOUT_MS = 105_000;

/**
 * TD-7 retry policy: exponential backoff, **max 5 attempts**, then dead-letter
 * with an Admin-visible failure. In pg-boss 12 this is a per-QUEUE option, not
 * a constructor one, so it is applied at `createQueue` for every queue.
 * `retryLimit` counts retries after the initial execution, hence four.
 */
export const TD7_RETRY_POLICY = { retryLimit: 4, retryBackoff: true } as const;

interface WorkerDefinition {
  readonly name: string;
  readonly handler: WorkHandler<object, void>;
}

export function createBoss(config: AppConfig): PgBoss {
  return new PgBoss({
    connectionString: config.DATABASE_URL,
    max: PG_BOSS_MAX_CONNECTIONS,
  });
}

/**
 * The single catalog of workers this implementation actually starts.
 * `startJobRunner` registers this list and readiness derives its expectations
 * from the same list, so health cannot drift onto a second set of queue names.
 */
/**
 * Unschedules every cron schedule whose queue this release does not own, and
 * removes that queue's never-started jobs. See the call site for why. Exported
 * and boss-shaped so it is testable without a live queue.
 */
export async function retireUnownedSchedules(
  boss: {
    getSchedules: () => Promise<{ name: string }[]>;
    unschedule: (name: string) => Promise<void>;
    deleteQueuedJobs: (name: string) => Promise<void>;
  },
  ownedQueues: readonly string[],
  log: (queue: string, detail: Record<string, unknown>) => void,
): Promise<string[]> {
  const owned = new Set(ownedQueues);
  const retired: string[] = [];
  for (const schedule of await boss.getSchedules()) {
    if (owned.has(schedule.name) || retired.includes(schedule.name)) continue;
    await boss.unschedule(schedule.name);
    // Only what is still QUEUED: a retired queue's completed and failed history
    // is evidence, and is left to pg-boss's own retention. A queue that no
    // longer exists has nothing to delete — that is not a failure.
    await boss.deleteQueuedJobs(schedule.name).catch(() => undefined);
    log(schedule.name, { schedule_retired: true });
    retired.push(schedule.name);
  }
  return retired;
}

export function createWorkerCatalog(
  prisma: PrismaClient,
  storage: ReturnType<typeof createStorageClients>,
  log: (queue: string, detail: Record<string, unknown>) => void,
  /** `null` where online classes are not configured (TD-13): the reconciler
   *  then still re-queues imports and still trusts a staged file. */
  provider: OnlineClassProvider | null = null,
  /** R278 — where the place database lives; `null` skips its refresh (tests). */
  placeDatabasePath: string | null = null,
): readonly WorkerDefinition[] {
  return [
    {
      // token.purge (TD-7): ConsumedToken past its TTL horizon, and
      // RefreshToken past expires_at (Revision 16). Fail-closed: a presented
      // token with no row is rejected exactly as an expired one is.
      name: QUEUES.tokenPurge,
      handler: async () => {
        const consumed = await prisma.consumedToken.deleteMany({
          where: { expiresAt: { lte: new Date() } },
        });
        const refresh = await purgeExpiredRefreshTokens(prisma, new Date());
        log(QUEUES.tokenPurge, {
          consumed_tokens: consumed.count,
          refresh_tokens: refresh,
        });
      },
    },
    {
      // ratelimit.purge (TD-7, Revision 14): elapsed quota windows.
      // Housekeeping only; the synchronous quota decision never depends on it.
      name: QUEUES.rateLimitPurge,
      handler: async () => {
        const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const deleted = await prisma.rateLimitCounter.deleteMany({
          where: { windowStart: { lt: cutoff } },
        });
        log(QUEUES.rateLimitPurge, { counters: deleted.count });
      },
    },
    {
      // trash.retention-purge (BR-15, R59.4 closed by the Owner 2026-09-04).
      // Reuses the manual purge's own body, so what an expiry destroys and what
      // a Super Admin destroys cannot drift apart.
      name: QUEUES.trashRetentionPurge,
      handler: async () => {
        const counts = await purgeExpiredEntries(prisma, new Date());
        // COUNTS only (TD-14). `blocked` and `unsupported` staying non-zero for
        // days is the signal worth watching: it means the window is expiring on
        // records nothing can destroy.
        log(QUEUES.trashRetentionPurge, { ...counts });
      },
    },
    {
      // application.retention-purge (§4.10a, Owner 2026-09-04): the eligibility
      // rule lives in the service, so the job is the schedule and nothing else.
      name: QUEUES.applicationRetentionPurge,
      handler: async () => {
        const { deleted } = await purgeElapsedApplications(prisma, new Date());
        // A COUNT, never an id or a name (TD-14): the log line must not become
        // a record of who was deleted.
        log(QUEUES.applicationRetentionPurge, { applications: deleted });
      },
    },
    {
      // registration.rejected-purge (R133 §14). It soft-deletes through the
      // account's own lifecycle, so the ordinary seven-day window and the
      // ordinary purge do the rest — one deletion path, and a week in which a
      // Super Admin can undo a sweep nobody asked for.
      name: QUEUES.rejectedRegistrationPurge,
      handler: async () => {
        const counts = await purgeElapsedRejectedRegistrations(prisma, new Date());
        // Counts only (TD-14). `skipped` staying non-zero is the signal worth
        // watching: an account the clock reaches but cannot delete.
        log(QUEUES.rejectedRegistrationPurge, { ...counts });
      },
    },
    {
      // audit.purge (TD-7, Revision 19): both the authentication-action
      // allowlist and the age horizon are enforced by the repository.
      name: QUEUES.auditPurge,
      handler: async () => {
        const deleted = await purgeExpiredAuthRows(prisma, new Date());
        log(QUEUES.auditPurge, { audit_rows: deleted });
      },
    },
    {
      name: QUEUES.consentReevaluate,
      handler: async ([job]) => {
        const payload = (job?.data ?? {}) as { session_id?: string };
        if (!job || !payload.session_id) {
          throw new Error('consent.reevaluate requires session_id');
        }
        await ensureDurableLegacyFollowup(
          prisma,
          job.id,
          QUEUES.consentReevaluate,
          { session_id: payload.session_id },
          payload.session_id,
        );
        const outcome = await reevaluateSessionConsent(prisma, payload.session_id);
        log(QUEUES.consentReevaluate, {
          session_id: outcome.sessionId,
          recordings_inspected: outcome.recordingsInspected,
          // R170 §3 — warnings, never forced states.
          warnings_raised: outcome.warningsRaised,
          warnings_cleared: outcome.warningsCleared,
        });
      },
    },
    {
      name: QUEUES.contentBucketMigrate,
      handler: async ([job]) => {
        const durableId = (job?.data as { retirement_id?: string } | undefined)?.retirement_id;
        if (durableId) return executeRetirement(prisma, storage, durableId);
        const payload = (job?.data ?? {}) as {
          content_id?: string;
          target_bucket?: string;
          operation?: string;
          source_key?: string;
        };
        if (!job || !payload.content_id || payload.target_bucket !== BUCKETS.private) {
          throw new Error('content.bucket-migrate requires content_id and target_bucket=private');
        }
        if (payload.operation === 'retire_public' && !payload.source_key) {
          throw new Error('content.bucket-migrate retire_public requires source_key');
        }
        if (payload.source_key) {
          const record = await prisma.$transaction((tx) => importLegacyRetirement(tx, payload));
          return executeRetirement(prisma, storage, record.id);
        }
        const durablePayload = {
          content_id: payload.content_id,
          target_bucket: BUCKETS.private,
          ...(payload.operation === undefined ? {} : { operation: payload.operation }),
          ...(payload.source_key === undefined ? {} : { source_key: payload.source_key }),
        };
        await ensureDurableLegacyFollowup(
          prisma,
          job.id,
          QUEUES.contentBucketMigrate,
          durablePayload,
          payload.source_key === undefined
            ? payload.content_id
            : contentMigrationSingletonKey(payload.content_id, payload.source_key),
        );
        // R170 §3 — a legacy consent payload (pre-durable, no `retirement_id`)
        // moves NOTHING now: the consent-forced migration and the public
        // retirement on consent grounds are withdrawn. It is acknowledged and
        // logged, never executed; the durable follow-up above keeps the
        // obligation's history visible.
        const outcome = { contentId: payload.content_id, state: 'withdrawn_r170' as const };
        log(QUEUES.contentBucketMigrate, {
          content_id: outcome.contentId,
          state: outcome.state,
        });
      },
    },
    {
      name: QUEUES.contentQuarantinePurge,
      handler: async ([job]) => {
        const durable = job?.data as { retirement_id?: string; operation?: string } | undefined;
        if (durable?.retirement_id) return executeRetirement(prisma, storage, durable.retirement_id);
        if (durable?.operation === 'reconcile') {
          await importLegacyRetirements(prisma);
          await reconcileRetirements(prisma);
          return;
        }
        const payload = (job?.data ?? {}) as {
          operation?: string;
          content_id?: string;
          bucket?: string;
          storage_key?: string;
        };
        if (!job || !payload.content_id || !payload.bucket || !payload.storage_key) {
          throw new Error(
            'content.quarantine-purge requires an exact content coordinate',
          );
        }
        const record = await prisma.$transaction((tx) => importLegacyRetirement(tx, payload));
        await executeRetirement(prisma, storage, record.id);
        log(QUEUES.contentQuarantinePurge, {
          operation: payload.operation,
          content_id: payload.content_id,
          state: 'retired',
        });
      },
    },
    {
      name: QUEUES.uploadGc,
      handler: async ([job]) => {
        if (!job) throw new Error('upload.gc requires a pg-boss job');
        const result = await collectAbandonedUploadPage(
          storage,
          (job.data ?? {}) as UploadGcPayload,
          job.id,
        );
        if (result.next) {
          await prisma.$transaction(async (tx) => {
            await enqueue(
              tx,
              JOB_QUEUES.uploadGc,
              { ...result.next! },
              uploadGcContinuationSingletonKey(result.next!),
            );
          });
        }
        log(QUEUES.uploadGc, {
          bucket: result.bucket,
          prefix: result.prefix,
          scanned: result.scanned,
          deleted: result.deleted,
          retained: result.retained,
          continuation_enqueued: result.next !== null,
        });
      },
    },
    {
      /**
       * **`content.quarantine-sweep`** (SRS Revision 170 §10) — the twin of
       * `upload.gc` for `quarantine/`: one bounded page per job, the next page
       * enqueued in a transaction, counts logged and never a key (TD-14).
       */
      name: QUEUES.contentQuarantineSweep,
      handler: async ([job]) => {
        if (!job) throw new Error('content.quarantine-sweep requires a pg-boss job');
        const result = await collectExpiredQuarantinePage(
          storage,
          (job.data ?? {}) as UploadGcPayload,
          job.id,
          (contentId) => quarantinedObjectIsOwed(prisma, contentId),
        );
        if (result.next) {
          await prisma.$transaction(async (tx) => {
            await enqueue(
              tx,
              JOB_QUEUES.contentQuarantineSweep,
              { ...result.next! },
              quarantineSweepContinuationSingletonKey(result.next!),
            );
          });
        }
        log(QUEUES.contentQuarantineSweep, {
          bucket: result.bucket,
          prefix: result.prefix,
          scanned: result.scanned,
          deleted: result.deleted,
          retained: result.retained,
          continuation_enqueued: result.next !== null,
        });
      },
    },
    {
      // Nightly rolling-horizon extension. An empty payload sweeps every active
      // schedule; per-schedule reconciliation uses the same handler.
      name: QUEUES.sessionMaterialize,
      handler: async ([job]) => {
        const payload = (job?.data ?? {}) as { schedule_id?: string };
        const results = await runMaterialization(prisma, payload);
        log(QUEUES.sessionMaterialize, {
          schedules: results.length,
          created: results.reduce((n, result) => n + result.created, 0),
          left_alone: results.reduce(
            (n, result) => n + result.protectedSessions.length,
            0,
          ),
        });
      },
    },
    {
      // Event-driven R100 ingestion. Failure is re-thrown by the service path
      // so pg-boss applies TD-7 retry/backoff instead of losing the recording.
      // That includes a post-commit staging-delete failure: the relation stays
      // authoritative, and the retry short-circuits to exact-key cleanup.
      name: QUEUES.sessionRecordingIngest,
      handler: async ([job]) => {
        const payload = (job?.data ?? {}) as { recording_id?: string };
        if (!payload.recording_id) return;
        const outcome = await ingestRecording(
          prisma,
          storage,
          payload.recording_id,
        );
        log(QUEUES.sessionRecordingIngest, {
          recording_id: outcome.recordingId,
          educational_content_id: outcome.contentId,
          already_ingested: outcome.alreadyIngested,
          staging_cleaned: outcome.stagingCleaned ?? null,
        });
      },
    },
    {
      name: QUEUES.sessionRecordingReconcile,
      handler: async () => {
        const outcome = await reconcileRecordings(prisma, storage, provider);
        log(QUEUES.sessionRecordingReconcile, { ...outcome });
      },
    },
    {
      name: QUEUES.analyticsRetention,
      handler: async () => {
        const rolled = await applyUsageRetention(prisma, new Date());
        // Counts only (TD-14).
        const place = placeDatabasePath === null ? 'skipped' : await refreshPlaceDatabase(placeDatabasePath);
        log(QUEUES.analyticsRetention, { months_rolled: rolled.months, visits_deleted: rolled.visits, place_database: place });
      },
    },
  ];
}

/**
 * Starts the queue and registers the TD-7 cron handlers. Idempotent per
 * process: pg-boss stores schedules in Postgres, so re-registering the same
 * cron on restart replaces rather than duplicates it.
 */
export async function startJobRunner(
  boss: PgBoss,
  prisma: PrismaClient,
  config: AppConfig,
  readiness: JobRunnerReadiness,
): Promise<void> {
  try {
    // R100's worker needs object storage. It owns its clients rather than
    // coupling the HTTP app and worker boot sequences to share an idle client.
    const storage = createStorageClients(config);
    const log = (queue: string, detail: Record<string, unknown>): void => {
      process.stdout.write(
        `${JSON.stringify({ time: new Date().toISOString(), level: 'info', job: queue, ...detail })}\n`,
      );
    };
    const workers = createWorkerCatalog(prisma, storage, log, createOnlineClassProvider(config), config.NODE_ENV === 'production' ? config.GEOIP_DB_PATH : null);

    readiness.starting(workers.map((worker) => worker.name));
    await boss.start();

    for (const queue of Object.values(QUEUES)) {
      await boss.createQueue(queue, TD7_RETRY_POLICY);
      // `createQueue` is CREATE-IF-ABSENT. Without an explicit update, a queue
      // created by an older deployment silently retains obsolete retry/policy
      // settings forever even though startup appears to apply the constants.
      await boss.updateQueue(queue, TD7_RETRY_POLICY);
    }

    // Deployment/bootstrap reconciliation runs before any handler can consume
    // work. Readiness stays `starting` until every live recording-linked Session
    // has an ordinary durable reevaluation obligation.
    await importLegacyRetirements(prisma);
    await reconcileRetirements(prisma);
    const sweep = await enqueueConsentSafeguardingSweep(prisma);
    log('consent.safeguarding-sweep', {
      sessions_scanned: sweep.sessionsScanned,
      obligations_inserted: sweep.obligationsInserted,
      batches: sweep.batches,
      complete: true,
    });

    for (const worker of workers) {
      await boss.work(worker.name, worker.handler);
      readiness.workerRegistered(worker.name);
    }

    // pg-boss defaults to UTC regardless of the process/container TZ.
    const dailyOptions = { tz: config.TZ };
    await boss.schedule(QUEUES.sessionMaterialize, DAILY_AT_0330, {}, dailyOptions);
    await boss.schedule(QUEUES.tokenPurge, DAILY_AT_0330, {}, dailyOptions);
    await boss.schedule(QUEUES.rateLimitPurge, DAILY_AT_0330, {}, dailyOptions);
    await boss.schedule(QUEUES.auditPurge, DAILY_AT_0330, {}, dailyOptions);
    await boss.schedule(QUEUES.applicationRetentionPurge, DAILY_AT_0330, {}, dailyOptions);
    await boss.schedule(QUEUES.rejectedRegistrationPurge, DAILY_AT_0330, {}, dailyOptions);
    await boss.schedule(QUEUES.trashRetentionPurge, DAILY_AT_0330, {}, dailyOptions);
    await boss.schedule(QUEUES.uploadGc, DAILY_AT_0330, {}, dailyOptions);
    await boss.schedule(QUEUES.contentQuarantineSweep, DAILY_AT_0330, {}, dailyOptions);
    // Reconcile already-authorized exact obligations, never select objects or
    // Trash by age. pg-boss retry exhaustion cannot erase the domain backlog.
    await boss.schedule(QUEUES.contentQuarantinePurge, DAILY_AT_0330, { operation: 'reconcile' }, dailyOptions);
    await boss.schedule(QUEUES.sessionRecordingReconcile, EVERY_15_MINUTES, {}, dailyOptions);
    await boss.schedule(QUEUES.analyticsRetention, DAILY_AT_0330, {}, dailyOptions);

    /**
     * **A schedule the code no longer owns is RETIRED, not left to fire**
     * (found 2026-09-21 by «حالة النظام» on its first reading, R169 §11).
     *
     * pg-boss keeps a cron schedule in the DATABASE. When a release removes a
     * queue, its schedule stays — and goes on creating, every night, a job no
     * worker will ever take: `retention.educational-purge` (added by the
     * ten-year retention work, removed by R133) had piled up nine «late» jobs on
     * an installation that once ran it. Harmless to data, but it is exactly the
     * noise that teaches an operator to ignore the alarm.
     *
     * So after registering what this release DOES own, anything else is
     * unscheduled and its never-started jobs are removed. Only jobs still
     * QUEUED go — a retired queue's completed and failed history is evidence
     * and is left to pg-boss's own retention.
     */
    await retireUnownedSchedules(boss, Object.values(QUEUES), log);

    readiness.ready();
  } catch (error) {
    readiness.failed();
    throw error;
  }
}

export async function stopJobRunner(
  boss: PgBoss,
  readiness: JobRunnerReadiness,
): Promise<void> {
  // Let in-flight handlers finish rather than severing them mid-transaction.
  readiness.stopping();
  try {
    await boss.stop({
      graceful: true,
      timeout: JOB_SHUTDOWN_TIMEOUT_MS,
    });
  } finally {
    readiness.stopped();
  }
}
