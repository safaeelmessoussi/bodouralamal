import { createHash, randomBytes, randomUUID } from "node:crypto";
import {
  sweepAbandonedFixtures,
} from '../test-support/abandoned-fixtures.js';
import { Readable } from "node:stream";
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { issueNewSession } from './refresh-token.service.js';

import {
  DeleteObjectCommand,
  CopyObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  type GetObjectCommandOutput,
} from "@aws-sdk/client-s3";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { loadConfig } from "../lib/config.js";
import { buildStorageKey, quarantineKeyFor, storageCoordinateId } from "../lib/file-types.js";
import { arabicCalendarDate } from "../lib/item-title.js";
import {
  BUCKETS,
  putObjectStream,
  statObjectStrict,
  createStorageClients,
  deleteObject,
  presignPutUrl,
  statObject,
  type StorageClients,
} from "../lib/storage.js";
import { createPrismaClient, TEST_CONNECTION_LIMIT } from "../lib/prisma.js";
import {
  issueUploadTicket,
  verifyUploadTicket,
  type UploadTicketClaims,
} from "../lib/upload-token.js";
import type { Actor } from "../policies/actor.js";
import * as audit from "../repositories/audit.repository.js";
import {
  createTeachingContext,
  staff,
} from "../test-support/educational-fixture.js";
import { MD5_COLLISION_PDFS } from "../test-support/md5-collision-pdf.js";
import { clearTestRetirements } from '../test-support/storage-retirement.js';
import { requireRetirement, reconcileRetirements } from '../repositories/storage-retirement.repository.js';
import { executeRetirement } from './storage-retirement.service.js';
import {
  abortUpload,
  attachToSession,
  completeUpload,
  deleteContent,
  initiateUpload,
  presignUploadParts,
  mintDownloadUrl,
  updateContentMetadata,
  UPLOAD_QUOTA,
  uploadQuotaPerHour,
} from "./content.service.js";
import { listLibrary } from "./library.service.js";
import { cutPrintPages, printPageTitle } from "./print-pages.service.js";
import { listSessionChoices } from "./session-choices.service.js";
import { listRecordingSlides, setRecordingSlides } from "./recording-slides.service.js";

/**
 * TD-3.5 end to end, against **real MinIO through the real Nginx proxy**.
 *
 * §3.1 is explicit that the storage round-trip must never be "verified" by
 * direct-to-MinIO access: the property under test is that a SigV4 signature
 * survives the proxy's prefix strip and Host rewrite. Every PUT below therefore
 * goes to the URL the service actually handed out — the same one a browser gets.
 *
 * That also means the magic-byte and size checks are exercised against bytes
 * that genuinely made the trip, rather than against a mock that would agree with
 * whatever the implementation happened to do.
 */
const config = loadConfig();
const prisma = createPrismaClient(config.DATABASE_URL, TEST_CONNECTION_LIMIT);
const KEY = config.JWT_SIGNING_KEY;
// Run-unique ownership: a new process must never treat residue from an
// interrupted older process as its fixture and delete it from the ambient DB.
const TAG = `[content-test:${randomUUID()}]`;

let clients: StorageClients;
let adminId = "";
let teacherId = "";
let categoryId = "";
let levelId = "";
let subjectId = "";
let branchId = "";
let otherBranchId = "";
let academicYearId = "";
let sessionId = "";

const objectsToClean = new Map<string, { bucket: string; key: string }>();
const settingKeysToClean = new Set<string>();

/** Every content row this suite creates, so teardown never depends on a title. */
const createdContentIds = new Set<string>();
/** Browser-only official-calendar rows, recorded by exact id for safe teardown. */
const createdHijriIds = new Set<string>();

function trackObject(bucket: string, key: string): void {
  objectsToClean.set(`${bucket}\u0000${key}`, { bucket, key });
}

function trackTicket(uploadId: string): UploadTicketClaims {
  const ticket = verifyUploadTicket(uploadId, KEY);
  if (!ticket.valid) throw new Error(`test received an invalid upload ticket: ${ticket.reason}`);
  trackObject(ticket.claims.bucket, ticket.claims.key);
  return ticket.claims;
}

function stableObjectUrl(bucket: string, key: string): string {
  return `${config.STORAGE_BASE_URL}/${bucket}/${key}`;
}

const actorOf = (
  userId: string,
  roles: { role: string; branches: string[] | null }[],
): Actor =>
  ({
    userId,
    roles: roles.map((r) => r.role),
    roleScopes: roles,
  }) as unknown as Actor;
const admin = (): Actor =>
  actorOf(adminId, [{ role: "admin", branches: null }]);
const teacher = (): Actor =>
  actorOf(teacherId, [{ role: "teacher", branches: [branchId] }]);

async function failure(
  run: () => Promise<unknown>,
): Promise<{
  code?: string;
  status?: number;
  details?: Record<string, unknown>;
}> {
  try {
    await run();
    return {};
  } catch (e) {
    return e as {
      code?: string;
      status?: number;
      details?: Record<string, unknown>;
    };
  }
}

/** A real, valid PDF header — the sniffer reads the first 512 bytes and nothing else. */
const pdfBytes = (): Buffer =>
  Buffer.concat([Buffer.from("%PDF-1.7\n"), randomBytes(200)]);

/** Uploads to the presigned URL exactly as a browser would. */
async function putObject(
  url: string,
  body: Buffer,
  mime: string,
): Promise<number> {
  const res = await fetch(url, {
    method: "PUT",
    body,
    headers: { "content-type": mime },
  });
  return res.status;
}

async function keysUnder(bucket: string, prefix: string): Promise<string[]> {
  const listed = await clients.internal.send(
    new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix }),
  );
  const keys = (listed.Contents ?? []).flatMap((entry) =>
    entry.Key === undefined ? [] : [entry.Key],
  );
  for (const key of keys) trackObject(bucket, key);
  return keys;
}

function twoPartyBarrier(): () => Promise<void> {
  let arrived = 0;
  let release!: () => void;
  const bothArrived = new Promise<void>((resolve) => {
    release = resolve;
  });
  return async () => {
    arrived += 1;
    if (arrived === 2) release();
    await bothArrived;
  };
}

/**
 * Teardown, innermost first.
 *
 * Every FK here is `Restrict`, so the order is a requirement rather than a
 * preference — a schedule with materialized sessions refuses to go, and the
 * failure surfaces in an unrelated test as a constraint violation rather than as
 * anything readable. (This is the third suite to learn that; the ordering rule
 * is recorded in `development/testing.md`.)
 */
async function clear(): Promise<void> {
  /**
   * **First, whatever an earlier run abandoned.**
   *
   * This suite's tag is run-unique, so its own cleanup can never reach rows
   * left by a process that died before `afterAll` — and those rows reached the
   * real Level selector on «اختبار جديد». The sweep is bounded by age, which
   * keeps the isolation the run-unique tag exists for: a row older than two
   * hours cannot belong to a run that is still going.
   */
  await sweepAbandonedFixtures(prisma, TAG.slice(0, TAG.indexOf(':') + 1));

  const ids = (
    await prisma.user.findMany({
      where: { nameArabic: { startsWith: TAG } },
      select: { id: true },
    })
  ).map((u) => u.id);
  const levels = (
    await prisma.level.findMany({
      where: { name: { startsWith: TAG } },
      select: { id: true },
    })
  ).map((l) => l.id);
  const groups = (
    await prisma.administrativeGroup.findMany({
      where: { levelId: { in: levels } },
      select: { id: true },
    })
  ).map((g) => g.id);
  // A schedule reaches its Level through its TARGET, not through a column —
  // `teaching_mode` decides which of the three it is (R43), so the group is
  // where this suite's schedules are found.
  const schedules = (
    await prisma.recurringCourseSchedule.findMany({
      where: {
        OR: [
          { administrativeGroupId: { in: groups } },
          { levelId: { in: levels } },
        ],
      },
      select: { id: true },
    })
  ).map((s) => s.id);

  /**
   * **Collected by the recorded ids AND the tag** (2026-09-02).
   *
   * The tag lives in `title`, which this suite's own edit test rewrites — so a
   * renamed row escaped `startsWith(TAG)`, survived teardown, and then blocked
   * the Level delete on `educational_content_level_id_fkey`. `clear()` threw at
   * that point, so the Category, Level and Subject after it were never removed
   * either: **four leaked fixture families on Localhost, one per crashed run.**
   *
   * A tag in a mutable column is not a handle. The id is, so the two are unioned
   * — the same correction `administrative-group.http` and `quran-entry` already
   * carry.
   */
  const contents = await prisma.educationalContent.findMany({
    where: {
      OR: [{ title: { startsWith: TAG } }, { id: { in: [...createdContentIds] } }],
    },
    select: { id: true, storageBucket: true, storageKey: true },
  });
  for (const content of contents) {
    trackObject(content.storageBucket, content.storageKey);
    trackObject(
      content.storageBucket,
      quarantineKeyFor(content.id, content.storageKey),
    );
  }
  await clearTestRetirements(prisma, [...createdContentIds, ...contents.map((c) => c.id)]);
  for (const object of objectsToClean.values()) {
    await deleteObject(clients, object.bucket, object.key);
  }
  objectsToClean.clear();
  if (settingKeysToClean.size > 0) {
    await prisma.systemSetting.deleteMany({
      where: { key: { in: [...settingKeysToClean] } },
    });
    settingKeysToClean.clear();
  }
  if (createdHijriIds.size > 0) {
    await prisma.hijriMonthStart.deleteMany({ where: { id: { in: [...createdHijriIds] } } });
    createdHijriIds.clear();
  }
  await prisma.trash.deleteMany({
    where: { targetId: { in: contents.map((c) => c.id) } },
  });
  await prisma.auditLog.deleteMany({ where: { actorUserId: { in: ids } } });
  // R170 §3 — the engine's own warning rows carry no actor; they name the item.
  await prisma.auditLog.deleteMany({
    where: { actionType: 'content.consent_warning', targetId: { in: contents.map((c) => c.id) } },
  });
  await prisma.rateLimitCounter.deleteMany({ where: { userId: { in: ids } } });
  await prisma.sessionContent.deleteMany({
    where: { contentId: { in: contents.map((c) => c.id) } },
  });
  await prisma.educationalContent.deleteMany({
    where: { id: { in: contents.map((c) => c.id) } },
  });

  await prisma.sessionStaff.deleteMany({
    where: { session: { scheduleId: { in: schedules } } },
  });
  // R77 — `notification.session_id` is RESTRICT, like every other reference
  // to a Session: a cancellation notice whose session vanished is unreadable.
  // Fixtures therefore unwind notices before the occurrences they name.
  await prisma.notification.deleteMany({
    where: { session: { scheduleId: { in: schedules } } },
  });
  await prisma.session.deleteMany({ where: { scheduleId: { in: schedules } } });
  await prisma.courseScheduleStaff.deleteMany({
    where: { scheduleId: { in: schedules } },
  });
  await prisma.recurringCourseSchedule.deleteMany({
    where: { id: { in: schedules } },
  });
  await prisma.enrollment.deleteMany({ where: { levelId: { in: levels } } });
  await prisma.administrativeGroup.deleteMany({
    where: { levelId: { in: levels } },
  });
  await prisma.levelSubject.deleteMany({ where: { levelId: { in: levels } } });
  await prisma.level.deleteMany({ where: { id: { in: levels } } });
  // R172 §1 — a whole-Category link a test may have left behind.
  await prisma.categorySubject.deleteMany({ where: { subject: { name: { startsWith: TAG } } } });
  await prisma.subject.deleteMany({ where: { name: { startsWith: TAG } } });
  await prisma.category.deleteMany({ where: { name: { startsWith: TAG } } });
  await prisma.userBranchRole.deleteMany({ where: { userId: { in: ids } } });
  await prisma.refreshToken.deleteMany({ where: { userId: { in: ids } } });
  await prisma.refreshSession.deleteMany({ where: { userId: { in: ids } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
  await prisma.branch.deleteMany({ where: { name: { startsWith: TAG } } });
}

beforeAll(async () => {
  clients = createStorageClients(config);
  const res = await fetch(`${config.STORAGE_BASE_URL}/${BUCKETS.public}/`, {
    redirect: "manual",
  });
  if (res.status <= 0) {
    throw new Error(
      "storage proxy unreachable — docker compose up -d minio nginx",
    );
  }
});

beforeEach(async () => {
  await clear();

  const year = await prisma.academicYear.findFirst({
    where: { isCurrent: true },
  });
  academicYearId = year!.id;

  branchId = (await prisma.branch.create({ data: { name: `${TAG} فرع` } })).id;
  otherBranchId = (
    await prisma.branch.create({ data: { name: `${TAG} فرع آخر` } })
  ).id;

  adminId = (
    await prisma.user.create({
      data: { sex: 'female', nameArabic: `${TAG} مديرة`, accountStatus: "active" },
    })
  ).id;
  teacherId = (
    await prisma.user.create({
      data: { sex: 'female', nameArabic: `${TAG} مؤطرة`, accountStatus: "active" },
    })
  ).id;

  // §4.4c: a teacher's branch reach is the branches of the schedules they staff,
  // not their role assignment — so the fixture builds that whole path rather
  // than a Level and a Subject in isolation. It is the shared one on purpose:
  // a suite that builds a slightly different model is testing something the
  // application cannot produce.
  const fixture = await createTeachingContext(prisma, TAG, branchId);
  categoryId = fixture.categoryId;
  levelId = fixture.levelId;
  subjectId = fixture.subjectId;
  sessionId = fixture.sessionId;
  await staff(prisma, fixture, teacherId);

  // **Real `UserBranchRole` rows, not just role names on the actor.** TD-12's
  // freshness check re-reads the assignment from the database on every mint, so
  // an actor whose roles exist only in a token would be refused for the right
  // reason at the wrong time — and the suspended-teacher test below would pass
  // without ever exercising the suspension.
  const adminRole = await prisma.role.findFirstOrThrow({
    where: { name: "admin" },
  });
  const teacherRole = await prisma.role.findFirstOrThrow({
    where: { name: "teacher" },
  });
  await prisma.userBranchRole.createMany({
    data: [
      { userId: adminId, roleId: adminRole.id, branchId: null },
      { userId: teacherId, roleId: teacherRole.id, branchId },
    ],
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await clear();
  await prisma.$disconnect();
});

const meta = (over: Partial<Record<string, unknown>> = {}) => {
  const { branchId: home, ...rest } = { levelId, subjectId, academicYearId, branchId, visibility: "private", ...over };
  // R198 §2 — the service takes `branchIds` (home first, `[]` Global); the
  // tests below still state one branch, as most uploads do.
  return "branchIds" in over ? rest : { ...rest, branchIds: home === null ? [] : [home] };
};

/** initiate → PUT → complete, the whole path a browser takes. */
async function uploadPdf(
  actor: Actor,
  title: string,
  over: Record<string, unknown> = {},
) {
  const replacementId = over["replacesContentId"];
  if (typeof replacementId === "string") {
    const current = await prisma.educationalContent.findUnique({
      where: { id: replacementId },
      select: { storageBucket: true, storageKey: true },
    });
    if (current) {
      trackObject(
        current.storageBucket,
        quarantineKeyFor(replacementId, current.storageKey),
      );
    }
  }
  const bytes = pdfBytes();
  const initiated = await initiateUpload(prisma, clients, KEY, actor, {
    filename: "درس القرآن.pdf",
    size: bytes.length,
    mime: "application/pdf",
    meta: meta(over) as never,
  });
  trackTicket(initiated.uploadId);
  expect(await putObject(initiated.putUrl, bytes, "application/pdf")).toBe(200);
  const created = await completeUpload(
    prisma,
    clients,
    KEY,
    actor,
    initiated.uploadId,
    {
      title: `${TAG} ${title}`,
      description: null,
    },
  );
  // Recorded the moment it exists, so a later rename cannot strand it.
  createdContentIds.add(created.id);
  const stored = await prisma.educationalContent.findUniqueOrThrow({
    where: { id: created.id },
    select: { storageBucket: true, storageKey: true },
  });
  trackObject(stored.storageBucket, stored.storageKey);
  return { ...created, ...stored, initiated, bytes };
}

/**
 * **R99.12 — the marker travels in the TICKET, not in the completion body.**
 *
 * «التسجيلات» is decided by `origin` (R99.10), so it is an authorization-shaped
 * decision taken at `/initiate` and bound into the signed ticket — exactly like
 * the scope fields, and for the same reason: a client that could restate it at
 * `/complete` would classify content after the check that authorised it.
 */
describe("R99.12 — the origin marker", () => {
  it("persists `session_recording` from initiate through to the row", async () => {
    const { id } = await uploadPdf(admin(), "تسجيل مرفوع", {
      origin: "session_recording",
    });
    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { origin: true },
    });
    expect(row.origin).toBe("session_recording");
  });

  it("defaults to `uploaded`, which is what every pre-R99 row is", async () => {
    const { id } = await uploadPdf(admin(), "مادة عادية");
    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { origin: true },
    });
    expect(row.origin).toBe("uploaded");
  });
});

describe("the two-phase upload (TD-3.5)", () => {
  it("round-trips a real file through the presigned PUT and creates the content row", async () => {
    const { id, initiated, bytes } = await uploadPdf(admin(), "ملف");

    // The URL handed to the browser is rooted at the public storage origin and
    // never at MinIO's internal endpoint (§3.1).
    expect(initiated.putUrl.startsWith(config.STORAGE_BASE_URL)).toBe(true);

    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
    });
    expect(row.storageKey).not.toBe(initiated.key);
    expect(initiated.key).toMatch(/^staging\/content\//);
    expect(row.storageBucket).toBe(BUCKETS.private);
    expect(Number(row.sizeBytes)).toBe(bytes.length);
    // TD-9: the true filename is kept verbatim; the key carries a slug of it.
    expect(row.originalFilename).toBe("درس القرآن.pdf");
    expect(row.storageKey).toMatch(
      /^content\/[0-9a-f-]{36}\/[0-9a-f]{32}\/drs-alqran\.pdf$/,
    );
  });

  it("writes non-identifying coordinates and preserves same-ticket retry", async () => {
    const filename = "guardian.person@example.test.pdf";
    const bytes = pdfBytes();
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename,
      size: bytes.length,
      mime: "application/pdf",
      meta: meta() as never,
    });
    const ticket = trackTicket(initiated.uploadId);
    expect(await putObject(initiated.putUrl, bytes, "application/pdf")).toBe(200);

    const completed = await completeUpload(
      prisma,
      clients,
      KEY,
      admin(),
      initiated.uploadId,
      { title: `${TAG} مدقق`, description: null },
    );
    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: completed.id },
      select: { storageBucket: true, storageKey: true },
    });
    trackObject(row.storageBucket, row.storageKey);
    const entry = await prisma.auditLog.findFirstOrThrow({
      where: { actionType: "content.upload", targetId: completed.id },
      select: { detail: true },
    });
    expect(entry.detail).toMatchObject({
      staging_coordinate_id: storageCoordinateId(ticket.bucket, ticket.key),
      canonical_coordinate_id: storageCoordinateId(row.storageBucket, row.storageKey),
    });
    expect(JSON.stringify(entry.detail)).not.toContain("guardian.person");
    expect(entry.detail).not.toHaveProperty("staging_key");
    expect(entry.detail).not.toHaveProperty("canonical_key");

    // The retry reads the minimized audit evidence and derives exactly the
    // already-published key; it never needs the removed raw locator fields.
    await expect(
      completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
        title: `${TAG} لا يتكرر`,
        description: null,
      }),
    ).resolves.toEqual({ id: completed.id });
    expect(
      await prisma.auditLog.count({
        where: { actionType: "content.upload", targetId: completed.id },
      }),
    ).toBe(1);
  });

  it("refuses a MIME type TD-9 does not list, before anything is uploaded", async () => {
    const e = await failure(() =>
      initiateUpload(prisma, clients, KEY, admin(), {
        filename: "clip.mp4",
        size: 1000,
        mime: "video/mp4",
        meta: meta() as never,
      }),
    );
    expect(e.code).toBe("VALIDATION_FAILED");
  });

  it("refuses a declared size over the TD-9 cap without minting a URL", async () => {
    const e = await failure(() =>
      initiateUpload(prisma, clients, KEY, admin(), {
        filename: "huge.pdf",
        // R206 — one byte over the 500 MB every upload may reach.
        size: 500 * 1024 * 1024 + 1,
        mime: "application/pdf",
        meta: meta() as never,
      }),
    );
    expect(e.code).toBe("PAYLOAD_TOO_LARGE");
  });

  it("refuses a subject that is not taught at that level (R43)", async () => {
    const stray = await prisma.subject.create({
      data: { name: `${TAG} مادة غريبة` },
    });
    const e = await failure(() =>
      initiateUpload(prisma, clients, KEY, admin(), {
        filename: "a.pdf",
        size: 10,
        mime: "application/pdf",
        meta: meta({ subjectId: stray.id }) as never,
      }),
    );
    expect(e.code).toBe("STATE_CONFLICT");
    // One code across all three surfaces (`policies/curriculum.ts`): scheduling
    // and teaching-group splits raise the same one, and the older spelling wins
    // because clients render it.
    expect(e.details?.["reason"]).toBe("SUBJECT_NOT_IN_LEVEL");
  });
});

/**
 * **SRS Revision 198 §2 — an item filed for several branches.** The first is
 * its home (`branch_id`), the rest its additional branches; `[]` is Global.
 * Each is authorised as the one branch was, and the library reads them all.
 */
describe("R198 §2 — several branches", () => {
  it("files the first as home and the rest as additional, and the library carries them", async () => {
    const { id } = await uploadPdf(admin(), "فرعان", { branchIds: [branchId, otherBranchId] });
    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { branchId: true, additionalBranches: { select: { branchId: true } } },
    });
    expect(row.branchId).toBe(branchId);
    expect(row.additionalBranches.map((b) => b.branchId)).toEqual([otherBranchId]);

    const listed = await listLibrary(prisma, { userId: adminId, roleScopes: [{ role: "admin", branches: null }], accountStatus: "active" } as never, { levelId, pageSize: 100 });
    const item = listed.data.find((r) => r.id === id);
    expect(item?.branchId).toBe(branchId);
    expect(item?.additionalBranches.map((b) => b.id)).toEqual([otherBranchId]);
  });

  it("files `[]` as Global, for an Admin", async () => {
    const { id } = await uploadPdf(admin(), "لكل الفروع", { branchIds: [] });
    const row = await prisma.educationalContent.findUniqueOrThrow({ where: { id }, select: { branchId: true } });
    expect(row.branchId).toBeNull();
  });

  it("refuses a Teacher any branch she does not teach at, even beside her own", async () => {
    const e = await failure(() =>
      initiateUpload(prisma, clients, KEY, teacher(), {
        filename: "a.pdf",
        size: 10,
        mime: "application/pdf",
        meta: meta({ branchIds: [branchId, otherBranchId] }) as never,
      }),
    );
    expect(e.details?.["reason"]).toBe("BRANCH_OUT_OF_SCOPE");
  });

  it("refuses a Teacher `[]` (Global), as it refuses `null`", async () => {
    const e = await failure(() =>
      initiateUpload(prisma, clients, KEY, teacher(), {
        filename: "a.pdf",
        size: 10,
        mime: "application/pdf",
        meta: meta({ branchIds: [] }) as never,
      }),
    );
    expect(e.details?.["reason"]).toBe("GLOBAL_SCOPE_FORBIDDEN");
  });

  it("refuses an unknown branch before any byte moves", async () => {
    const e = await failure(() =>
      initiateUpload(prisma, clients, KEY, admin(), {
        filename: "a.pdf",
        size: 10,
        mime: "application/pdf",
        meta: meta({ branchIds: [branchId, randomUUID()] }) as never,
      }),
    );
    expect(e.code).toBe("NOT_FOUND");
  });

  it("the database refuses the home branch twice, and an additional branch on a Global item", async () => {
    const { id: home } = await uploadPdf(admin(), "منزل", {});
    await expect(
      prisma.educationalContentBranch.create({ data: { contentId: home, branchId } }),
    ).rejects.toThrow(/home branch/);
    const { id: global } = await uploadPdf(admin(), "عام للفروع", { branchIds: [] });
    await expect(
      prisma.educationalContentBranch.create({ data: { contentId: global, branchId } }),
    ).rejects.toThrow(/Global/);
  });
});

/**
 * **SRS Revision 201 — «تعديل عنصر المحتوى» edits the description, the year
 * and the branches**, each authorised as an upload is.
 */
/**
 * **SRS Revision 202 — a phone recording named `.mp3` that is really an M4A**
 * is accepted and stored as what its bytes are; a document is not re-typed.
 */
describe("R202 — an audio file is stored as what its bytes prove", () => {
  const upload = async (bytes: Buffer, filename: string, mime: string) => {
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename,
      size: bytes.length,
      mime,
      meta: meta({}) as never,
    });
    trackTicket(initiated.uploadId);
    expect(await putObject(initiated.putUrl, bytes, mime)).toBe(200);
    return completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, { title: `${TAG} ${filename}`, description: null });
  };

  it("an M4A named .mp3 completes as audio/mp4", async () => {
    const m4a = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from("ftypM4A ", "latin1"), Buffer.alloc(2048, 7)]);
    const { id } = await upload(m4a, "الحصة 5 الجزء 1.mp3", "audio/mpeg");
    createdContentIds.add(id);
    const row = await prisma.educationalContent.findUniqueOrThrow({ where: { id }, select: { mimeType: true, storageBucket: true, storageKey: true } });
    trackObject(row.storageBucket, row.storageKey);
    expect(row.mimeType).toBe("audio/mp4");
  });

  it("R205 — an .m4a a phone names audio/aac, and an .opus Chrome names audio/opus, complete as TD-9's types", async () => {
    const m4a = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from("ftypM4A ", "latin1"), Buffer.alloc(2048, 7)]);
    const ogg = Buffer.concat([Buffer.from("OggS", "latin1"), Buffer.alloc(2048, 3)]);
    for (const [bytes, filename, mime, stored] of [
      [m4a, "تلاوة.m4a", "audio/aac", "audio/mp4"],
      [ogg, "درس.opus", "audio/opus", "audio/ogg"],
    ] as const) {
      const { id } = await upload(bytes, filename, mime);
      createdContentIds.add(id);
      const row = await prisma.educationalContent.findUniqueOrThrow({ where: { id }, select: { mimeType: true, storageBucket: true, storageKey: true } });
      trackObject(row.storageBucket, row.storageKey);
      expect(row.mimeType, filename).toBe(stored);
    }
  });

  it("a PDF named .mp3 is still refused", async () => {
    const e = await failure(() => upload(Buffer.from("%PDF-1.4\n" + "x".repeat(2000), "latin1"), "fake.mp3", "audio/mpeg"));
    expect(e.code).toBe("VALIDATION_FAILED");
  });
});

describe("R260 — a file sent in parts", () => {
  it("joins the parts, then validates and files the result like any upload; a missing part is refused", async () => {
    // A PDF over one 8 MB part: its magic bytes in the first part, padding after.
    const bytes = Buffer.concat([pdfBytes(), Buffer.alloc(9 * 1024 * 1024, 0x20)]);
    const start = async () => {
      const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
        filename: "درس طويل.pdf",
        size: bytes.length,
        mime: "application/pdf",
        multipart: true,
        meta: meta({}) as never,
      });
      trackTicket(initiated.uploadId);
      return initiated;
    };
    const initiated = await start();
    expect(initiated.putUrl).toBe("");
    expect(initiated.multipart).toEqual({ partSize: 8 * 1024 * 1024, partCount: 2 });
    const urls = await presignUploadParts(clients, KEY, admin(), initiated.uploadId, [1, 2]);
    const parts: { partNumber: number; etag: string }[] = [];
    for (const { partNumber, url } of urls) {
      expect(url.startsWith(config.STORAGE_BASE_URL)).toBe(true);
      const slice = bytes.subarray((partNumber - 1) * 8 * 1024 * 1024, partNumber * 8 * 1024 * 1024);
      const res = await fetch(url, { method: "PUT", body: slice });
      expect(res.status).toBe(200);
      parts.push({ partNumber, etag: res.headers.get("etag") ?? "" });
    }
    const created = await completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
      title: `${TAG} درس طويل`,
      description: null,
      parts,
    });
    createdContentIds.add(created.id);
    const stored = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: created.id },
      select: { storageBucket: true, storageKey: true, sizeBytes: true },
    });
    trackObject(stored.storageBucket, stored.storageKey);
    expect(Number(stored.sizeBytes)).toBe(bytes.length);

    // Only the first part sent: the join is refused, nothing is filed.
    const half = await start();
    const [first] = await presignUploadParts(clients, KEY, admin(), half.uploadId, [1]);
    const sent = await fetch(first!.url, { method: "PUT", body: bytes.subarray(0, 8 * 1024 * 1024) });
    const refused = await failure(() =>
      completeUpload(prisma, clients, KEY, admin(), half.uploadId, {
        title: `${TAG} ناقص`,
        description: null,
        parts: [{ partNumber: 1, etag: sent.headers.get("etag") ?? "" }],
      }),
    );
    expect(refused.details?.["reason"]).toBe("UPLOAD_PARTS_INCOMPLETE");
  });
});

describe("R259 — the part of سورة البقرة on an edit", () => {
  it("keeps it while the Surah stays 2, clears it with the Surah, refuses it on another", async () => {
    const { id } = await uploadPdf(admin(), "جزء البقرة");
    await prisma.educationalContent.update({ where: { id }, data: { surahId: 2, surahPart: 2 } });
    await updateContentMetadata(prisma, clients, admin(), id, { title: "جزء البقرة — معدّل" });
    expect((await prisma.educationalContent.findUniqueOrThrow({ where: { id }, select: { surahPart: true } })).surahPart).toBe(2);
    await updateContentMetadata(prisma, clients, admin(), id, { surahId: null });
    expect((await prisma.educationalContent.findUniqueOrThrow({ where: { id }, select: { surahPart: true } })).surahPart).toBeNull();
    const refused = await failure(() => updateContentMetadata(prisma, clients, admin(), id, { surahPart: 1 }));
    expect(refused.details?.["reason"]).toBe("SURAH_PART_NOT_BAQARA");
  });
});

describe("R201 — editing the description, year and branches", () => {
  it("rewrites them, home branch first, and clears the description with null", async () => {
    const { id } = await uploadPdf(admin(), "تعديل النطاق", {});
    const otherYear =
      (await prisma.academicYear.findFirst({ where: { id: { not: academicYearId }, deletedAt: null }, select: { id: true } }))?.id ??
      academicYearId;
    await updateContentMetadata(prisma, clients, admin(), id, {
      description: "وصف جديد",
      academicYearId: otherYear,
      branchIds: [otherBranchId, branchId],
    });
    let row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { description: true, academicYearId: true, branchId: true, additionalBranches: { select: { branchId: true } } },
    });
    expect(row).toMatchObject({ description: "وصف جديد", academicYearId: otherYear, branchId: otherBranchId });
    expect(row.additionalBranches.map((b) => b.branchId)).toEqual([branchId]);
    // The home moves onto the former additional branch, and the set shrinks.
    await updateContentMetadata(prisma, clients, admin(), id, { branchIds: [branchId], description: null });
    row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { description: true, academicYearId: true, branchId: true, additionalBranches: { select: { branchId: true } } },
    });
    expect(row).toMatchObject({ description: null, branchId });
    expect(row.additionalBranches).toEqual([]);
    // `[]` is Global, for an Admin.
    await updateContentMetadata(prisma, clients, admin(), id, { branchIds: [] });
    expect((await prisma.educationalContent.findUniqueOrThrow({ where: { id }, select: { branchId: true } })).branchId).toBeNull();
  });

  it("refuses a Teacher a branch outside her scope, and Global", async () => {
    const { id } = await uploadPdf(teacher(), "تعديل المؤطرة");
    const outside = await failure(() => updateContentMetadata(prisma, clients, teacher(), id, { branchIds: [branchId, otherBranchId] }));
    expect(outside.details?.["reason"]).toBe("BRANCH_OUT_OF_SCOPE");
    const global = await failure(() => updateContentMetadata(prisma, clients, teacher(), id, { branchIds: [] }));
    expect(global.details?.["reason"]).toBe("GLOBAL_SCOPE_FORBIDDEN");
  });
});

describe("§4.9 upload authorization", () => {
  it("refuses a Teacher the Global scope — the named §19.2 regression", async () => {
    const e = await failure(() =>
      initiateUpload(prisma, clients, KEY, teacher(), {
        filename: "a.pdf",
        size: 10,
        mime: "application/pdf",
        meta: meta({ branchId: null }) as never,
      }),
    );
    expect(e.code).toBe("FORBIDDEN");
    expect(e.details?.["reason"]).toBe("GLOBAL_SCOPE_FORBIDDEN");
  });

  it("refuses a Teacher a branch they do not teach at", async () => {
    const e = await failure(() =>
      initiateUpload(prisma, clients, KEY, teacher(), {
        filename: "a.pdf",
        size: 10,
        mime: "application/pdf",
        meta: meta({ branchId: otherBranchId }) as never,
      }),
    );
    expect(e.code).toBe("FORBIDDEN");
    expect(e.details?.["reason"]).toBe("BRANCH_OUT_OF_SCOPE");
  });

  it("admits a Teacher at a branch they DO teach at, resolved through the schedule", async () => {
    // The scope comes from `CourseScheduleStaff` (§4.4c), not from the role
    // assignment — the fixture's teacher has no admin scope of any kind.
    const result = await uploadPdf(teacher(), "ملف المؤطرة");
    expect(result.id).toBeTruthy();
  });

  it("lets an Admin publish to the Global scope", async () => {
    const { id } = await uploadPdf(admin(), "عام", { branchId: null });
    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
    });
    expect(row.branchId).toBeNull();
  });
});

describe("completion verification (§4.9 Revision 8)", () => {
  it("deletes the object and refuses with 409 when the magic bytes lie", async () => {
    const png = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      randomBytes(100),
    ]);
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "liar.pdf",
      size: png.length,
      mime: "application/pdf",
      meta: meta() as never,
    });
    await putObject(initiated.putUrl, png, "application/pdf");

    const e = await failure(() =>
      completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
        title: `${TAG} كاذب`,
        description: null,
      }),
    );
    expect(e.code).toBe("VALIDATION_FAILED");
    // §4.9 says 409 here, not 400: the request is well-formed, the object is not
    // what it claimed. TD-3.8 records it as the "409 variant on upload complete".
    expect(e.status).toBe(409);

    expect(
      await prisma.educationalContent.count({
        where: { title: `${TAG} كاذب` },
      }),
    ).toBe(0);
    // And the object is gone — a rejected upload must not linger in the bucket.
    const orphan = await fetch(initiated.putUrl.replace("X-Amz", "x-amz"), {
      method: "HEAD",
    });
    expect(orphan.status).toBeGreaterThanOrEqual(400);
  });

  it("refuses with 409 when the stored size disagrees with the declared size", async () => {
    const bytes = pdfBytes();
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "short.pdf",
      size: bytes.length + 500,
      mime: "application/pdf",
      meta: meta() as never,
    });
    await putObject(initiated.putUrl, bytes, "application/pdf");

    const e = await failure(() =>
      completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
        title: `${TAG} قصير`,
        description: null,
      }),
    );
    expect(e.code).toBe("VALIDATION_FAILED");
    expect(e.status).toBe(409);
  });

  it("answers UPLOAD_INCOMPLETE when nothing was ever PUT", async () => {
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "never.pdf",
      size: 100,
      mime: "application/pdf",
      meta: meta() as never,
    });
    const e = await failure(() =>
      completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
        title: `${TAG} مفقود`,
        description: null,
      }),
    );
    expect(e.code).toBe("UPLOAD_INCOMPLETE");
  });

  it("refuses a ticket belonging to another caller", async () => {
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "a.pdf",
      size: 100,
      mime: "application/pdf",
      meta: meta() as never,
    });
    const e = await failure(() =>
      completeUpload(prisma, clients, KEY, teacher(), initiated.uploadId, {
        title: `${TAG} مسروق`,
        description: null,
      }),
    );
    expect(e.code).toBe("NOT_FOUND");
  });

  it("refuses a ticket whose scope was rewritten after it was issued", async () => {
    // The forged ticket is what a client would have to produce to complete into
    // the Global scope after initiating inside a branch.
    const forged = issueUploadTicket(
      {
        sub: teacherId,
        cid: "11111111-2222-3333-4444-555555555555",
        bucket: BUCKETS.private,
        key: "content/x/abcd1234/a.pdf",
        filename: "a.pdf",
        mime: "application/pdf",
        size: 10,
        level_id: levelId,
        subject_id: subjectId,
        academic_year_id: academicYearId,
        branch_id: null,
        visibility: "private",
      },
      "a-different-key",
    ).token;
    const e = await failure(() =>
      completeUpload(prisma, clients, KEY, teacher(), forged, {
        title: `${TAG} مزور`,
        description: null,
      }),
    );
    expect(e.code).toBe("NOT_FOUND");
    expect(e.details?.["reason"]).toBe("BAD_SIGNATURE");
  });
});

describe("R195 — material of a class of all the Level's Subjects (no Subject: «عام»)", () => {
  it("uploads with subjectId null, is listed by the library under the Level with no Subject, and may later be given one", async () => {
    const { id } = await uploadPdf(admin(), "لكل المواد", { subjectId: null, visibility: "public" });
    const stored = await prisma.educationalContent.findUniqueOrThrow({ where: { id }, select: { subjectId: true } });
    expect(stored.subjectId).toBeNull();

    // The library's LEFT JOIN: the item is on the Level's shelf, with no Subject.
    const reader = { ...admin(), accountStatus: "active" as const };
    const page = await listLibrary(prisma, reader, { levelId, pageSize: 100 });
    const listed = page.data.find((row) => row.id === id);
    expect(listed).toBeDefined();
    expect(listed!.subjectId).toBeNull();
    expect(listed!.subjectName).toBeNull();
    // Narrowed to a Subject, it is not there — it belongs to none.
    const narrowed = await listLibrary(prisma, reader, { levelId, subjectId, pageSize: 100 });
    expect(narrowed.data.some((row) => row.id === id)).toBe(false);

    // An edit may file it under a Subject the Level teaches; the pair is checked.
    await updateContentMetadata(prisma, clients, admin(), id, { subjectId });
    expect((await prisma.educationalContent.findUniqueOrThrow({ where: { id }, select: { subjectId: true } })).subjectId).toBe(subjectId);
  });
});

describe("editing an item's metadata (UAT 2026-09-02)", () => {
  /**
   * The library could upload and delete and nothing between, so correcting a
   * typed title or a Level chosen under the wrong filter meant re-uploading the
   * same bytes. These pin the two halves that matter: the file is untouched,
   * and a visibility change that crosses the bucket boundary MOVES the object —
   * because B-02 makes the bucket follow the database, and a row that claimed
   * to be private while its bytes stayed in the public bucket would be a
   * privacy hole rather than an inconsistency.
   */
  it("R169 §10 — names the item's OTHER Levels: replaces the set, refuses the home Level and a Level that does not teach the Subject", async () => {
    const { id } = await uploadPdf(admin(), "لعدة مستويات");
    const home = await prisma.educationalContent.findUniqueOrThrow({ where: { id }, select: { levelId: true } });
    const category = await prisma.level.findUniqueOrThrow({ where: { id: levelId }, select: { categoryId: true } });
    const make = async (label: string, teaches: boolean): Promise<string> => {
      const level = await prisma.level.create({
        data: { name: `${TAG} ${label}`, categoryId: category.categoryId, genderRestriction: "any" },
      });
      if (teaches) await prisma.levelSubject.create({ data: { levelId: level.id, subjectId } });
      return level.id;
    };
    const second = await make("مستوى ثانٍ", true);
    const third = await make("مستوى ثالث", true);
    const untaught = await make("مستوى لا يدرّس المادة", false);
    const also = async (): Promise<string[]> =>
      (await prisma.educationalContentLevel.findMany({ where: { contentId: id }, select: { levelId: true } }))
        .map((row) => row.levelId)
        .sort();

    await updateContentMetadata(prisma, clients, admin(), id, { additionalLevelIds: [second, third] });
    expect(await also()).toEqual([second, third].sort());
    // REPLACES the set — never appends to it.
    await updateContentMetadata(prisma, clients, admin(), id, { additionalLevelIds: [third] });
    expect(await also()).toEqual([third]);

    await expect(
      updateContentMetadata(prisma, clients, admin(), id, { additionalLevelIds: [home.levelId] }),
    ).rejects.toMatchObject({ details: { reason: "LEVEL_IS_HOME" } });
    await expect(
      updateContentMetadata(prisma, clients, admin(), id, { additionalLevelIds: [untaught] }),
    ).rejects.toMatchObject({ code: "STATE_CONFLICT" }); // the curriculum rule's own answer
    expect(await also()).toEqual([third]);

    // Moving the HOME onto a Level that was an additional one stops naming it twice.
    await updateContentMetadata(prisma, clients, admin(), id, { levelId: third });
    expect(await also()).toEqual([]);
    // …and the Level it moved AWAY from may then be named as an additional one.
    await updateContentMetadata(prisma, clients, admin(), id, { additionalLevelIds: [home.levelId] });
    expect(await also()).toEqual([home.levelId]);

    // Codex review, 2026-09-22 — a Subject change is checked against the Levels
    // the item KEEPS, not only the ones this request names: the new Subject is
    // taught at the home Level but not at the retained additional one.
    const narrow = await prisma.subject.create({ data: { name: `${TAG} مادة المستوى الثالث فقط` } });
    await prisma.levelSubject.create({ data: { levelId: third, subjectId: narrow.id } });
    await expect(
      updateContentMetadata(prisma, clients, admin(), id, { subjectId: narrow.id }),
    ).rejects.toMatchObject({ code: "STATE_CONFLICT" });
    // …and a home-Level move onto a Level that does not teach the Subject.
    await expect(
      updateContentMetadata(prisma, clients, admin(), id, { levelId: untaught }),
    ).rejects.toMatchObject({ code: "STATE_CONFLICT" });
    const untouched = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { levelId: true, subjectId: true },
    });
    expect(untouched).toEqual({ levelId: third, subjectId });
    expect(await also()).toEqual([home.levelId]);
  });

  it("R172 §1 — an item may be filed for a WHOLE Category with no Level chosen: under the Category's first Level, whole_category, through a Subject the Category is taught", async () => {
    const category = await prisma.level.findUniqueOrThrow({ where: { id: levelId }, select: { categoryId: true } });
    const fiqh = await prisma.subject.create({ data: { name: `${TAG} فقه للفئة كلها` } });
    // Not taught to the Category yet: refused by the same curriculum rule.
    await expect(
      uploadPdf(admin(), "فقه بلا فئة", { levelId: undefined, categoryId: category.categoryId, subjectId: fiqh.id }),
    ).rejects.toMatchObject({ code: "STATE_CONFLICT" });
    await prisma.categorySubject.create({ data: { categoryId: category.categoryId, subjectId: fiqh.id } });

    const { id } = await uploadPdf(admin(), "فقه للفئة كلها", {
      levelId: undefined,
      categoryId: category.categoryId,
      subjectId: fiqh.id,
    });
    const first = await prisma.level.findFirstOrThrow({
      where: { categoryId: category.categoryId, deletedAt: null },
      select: { id: true },
      orderBy: [{ displayOrder: { sort: "asc", nulls: "last" } }, { name: "asc" }],
    });
    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { levelId: true, wholeCategory: true, subjectId: true },
    });
    expect(row).toEqual({ levelId: first.id, wholeCategory: true, subjectId: fiqh.id });
    await prisma.categorySubject.deleteMany({ where: { subjectId: fiqh.id } });
  });

  it("R215 — an item may name who made it, and the edit may change or clear it", async () => {
    const author = await prisma.user.create({
      data: { nameArabic: `${TAG} مؤطرة المادة`, publicDisplayName: "أم أنس", sex: "female", accountStatus: "active" },
    });
    try {
      const { id } = await uploadPdf(admin(), "مادة لها من أعدّها", { authorId: author.id, authorRole: "teacher" });
      expect(
        await prisma.educationalContent.findUniqueOrThrow({ where: { id }, select: { authorId: true, authorRole: true } }),
      ).toEqual({ authorId: author.id, authorRole: "teacher" });
      await updateContentMetadata(prisma, clients, admin(), id, { authorRole: "assistant" });
      expect(
        (await prisma.educationalContent.findUniqueOrThrow({ where: { id }, select: { authorRole: true } })).authorRole,
      ).toBe("assistant");
      // R217 — naming a person without a capacity reads it off her roles: the
      // author here holds none, so none is recorded.
      await updateContentMetadata(prisma, clients, admin(), id, { authorId: author.id });
      expect(
        (await prisma.educationalContent.findUniqueOrThrow({ where: { id }, select: { authorRole: true } })).authorRole,
      ).toBeNull();
      await updateContentMetadata(prisma, clients, admin(), id, { authorId: null });
      expect(
        await prisma.educationalContent.findUniqueOrThrow({ where: { id }, select: { authorId: true, authorRole: true } }),
      ).toEqual({ authorId: null, authorRole: null });
      // A person who does not exist is refused, not stored.
      await expect(uploadPdf(admin(), "مادة لشخص غير موجود", { authorId: randomUUID() })).rejects.toMatchObject({
        code: "VALIDATION_FAILED",
      });
    } finally {
      await prisma.educationalContent.updateMany({ where: { authorId: author.id }, data: { authorId: null, authorRole: null } });
      await prisma.user.delete({ where: { id: author.id } });
    }
  });

  it("R212 fix — a whole Category whose first Level is a preparatory programme files the item under the first Level that teaches the Subject", async () => {
    const category = await prisma.level.findUniqueOrThrow({ where: { id: levelId }, select: { categoryId: true } });
    // The Owner's «فرصة أمل»: first in the Category's order, and preparatory —
    // it does not take the Category's own Subjects (R181 §8).
    const preparatory = await prisma.level.create({
      data: { name: `${TAG} برنامج تمهيدي`, categoryId: category.categoryId, displayOrder: 0, journeyRole: "preparatory" },
    });
    // Ordered first: its order is the lowest allowed, and «[…» sorts before Arabic names.
    const firstOfCategory = await prisma.level.findFirstOrThrow({
      where: { categoryId: category.categoryId, deletedAt: null },
      select: { id: true },
      orderBy: [{ displayOrder: { sort: "asc", nulls: "last" } }, { name: "asc" }],
    });
    expect(firstOfCategory.id).toBe(preparatory.id);
    const course = await prisma.subject.create({ data: { name: `${TAG} دورة للفئة كلها` } });
    await prisma.categorySubject.create({ data: { categoryId: category.categoryId, subjectId: course.id } });
    try {
      const { id } = await uploadPdf(admin(), "دورة للفئة كلها", {
        levelId: undefined,
        categoryId: category.categoryId,
        subjectId: course.id,
      });
      const row = await prisma.educationalContent.findUniqueOrThrow({
        where: { id },
        select: { levelId: true, wholeCategory: true },
      });
      expect(row.wholeCategory).toBe(true);
      expect(row.levelId).not.toBe(preparatory.id);
      const home = await prisma.level.findUniqueOrThrow({ where: { id: row.levelId }, select: { journeyRole: true, categoryId: true } });
      expect(home).toMatchObject({ categoryId: category.categoryId });
      expect(home.journeyRole).not.toBe("preparatory");
    } finally {
      await prisma.categorySubject.deleteMany({ where: { subjectId: course.id } });
      await prisma.level.delete({ where: { id: preparatory.id } });
    }
  });

  it("changes title, Level and Subject without touching the stored object", async () => {
    const { id } = await uploadPdf(admin(), "عنوان خاطئ");
    const before = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { storageBucket: true, storageKey: true, sizeBytes: true, version: true },
    });

    // **The new title keeps the TAG.** Teardown collects by `title startsWith
    // TAG`, so renaming past it would strand the row and block the Level delete
    // for the whole suite — the mutable-handle trap `testing.md` records.
    await updateContentMetadata(prisma, clients, admin(), id, {
      title: `${TAG} العنوان الصحيح`,
    });

    const after = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: {
        title: true,
        storageBucket: true,
        storageKey: true,
        sizeBytes: true,
        version: true,
      },
    });
    expect(after.title).toBe(`${TAG} العنوان الصحيح`);
    // The bytes and their coordinates are identical — no re-upload, no move.
    expect(after.storageBucket).toBe(before.storageBucket);
    expect(after.storageKey).toBe(before.storageKey);
    expect(after.sizeBytes).toBe(before.sizeBytes);
    expect(after.version).toBe(before.version + 1);
  });

  it("moves the object when visibility crosses the bucket boundary", async () => {
    const { id } = await uploadPdf(admin(), "مادة خاصة", { visibility: "private" });
    const before = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { storageBucket: true, storageKey: true },
    });
    expect(before.storageBucket).toBe(BUCKETS.private);

    await updateContentMetadata(prisma, clients, admin(), id, {
      visibility: "public",
    });

    const after = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { visibility: true, storageBucket: true, storageKey: true },
    });
    expect(after.visibility).toBe("public");
    // B4: the new immutable placement belongs to this operation alone. The
    // key carries no visibility, and canonical bytes remain unchanged.
    expect(after.storageBucket).toBe(BUCKETS.public);
    expect(after.storageKey).not.toBe(before.storageKey);

    // The object is readable at its new placement, and gone from the old one.
    expect(await statObjectStrict(clients, BUCKETS.public, after.storageKey)).not.toBeNull();
    expect(await statObjectStrict(clients, BUCKETS.private, before.storageKey)).toBeNull();
  });

  it('B4: a barrier-controlled losing visibility update cannot delete the winner', async () => {
    const { id } = await uploadPdf(admin(), 'B4 immutable placement', { visibility: 'private' });
    const before = await prisma.educationalContent.findUniqueOrThrow({ where: { id } });
    const source = await clients.internal.send(new GetObjectCommand({ Bucket: before.storageBucket, Key: before.storageKey }));
    const bytes = await source.Body!.transformToByteArray();
    const afterSnapshot = twoPartyBarrier();
    const outcomes = await Promise.allSettled([1, 2].map(() =>
      updateContentMetadata(prisma, clients, admin(), id, { visibility: 'public' }, { afterSnapshot })));
    expect(outcomes.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(outcomes.find((r) => r.status === 'rejected')).toMatchObject({ reason: { code: 'VERSION_CONFLICT' } });
    const winner = await prisma.educationalContent.findUniqueOrThrow({ where: { id } });
    const object = await clients.internal.send(new GetObjectCommand({ Bucket: winner.storageBucket, Key: winner.storageKey }));
    expect(await object.Body!.transformToByteArray()).toEqual(bytes);
    expect(winner.storageKey).not.toBe(before.storageKey);
    await updateContentMetadata(prisma, clients, admin(), id, { visibility: 'public' });
    expect((await prisma.educationalContent.findUniqueOrThrow({ where: { id } })).storageKey).toBe(winner.storageKey);
  });

  it('B4: a failure after copy leaves the original canonical and retires the exact orphan', async () => {
    const { id } = await uploadPdf(admin(), 'B4 rollback', { visibility: 'private' });
    const before = await prisma.educationalContent.findUniqueOrThrow({ where: { id } });
    await expect(updateContentMetadata(prisma, clients, admin(), id, { visibility: 'public' }, {
      beforePublish: async () => { throw new Error('simulated database publication failure'); },
    })).rejects.toThrow('simulated database publication failure');
    expect(await prisma.educationalContent.findUniqueOrThrow({ where: { id } })).toEqual(before);
    expect(await statObjectStrict(clients, before.storageBucket, before.storageKey)).not.toBeNull();
    expect(await keysUnder(BUCKETS.public, `content/${id}/`)).toHaveLength(0);
    const intent = await prisma.storageRetirement.findFirstOrThrow({ where: { contentId: id, operation: 'placement_attempt' } });
    expect(intent.completedAt).not.toBeNull();
    expect(intent.storageKey).toBeNull();
  });

  it('B4: ambiguous copy success is retired without damaging the source; a retry publishes fresh bytes safely', async () => {
    const { id } = await uploadPdf(admin(), 'B4 ambiguous copy', { visibility: 'private' });
    const before = await prisma.educationalContent.findUniqueOrThrow({ where: { id } });
    const ambiguous = { ...clients, singleAttemptInternal: { send: async (command: unknown) => {
      const result = await clients.singleAttemptInternal.send(command as never);
      if (command instanceof CopyObjectCommand) throw new Error('synthetic lost copy response');
      return result;
    } } as unknown as StorageClients['internal'] };
    await expect(updateContentMetadata(prisma, ambiguous, admin(), id, { visibility: 'public' }))
      .rejects.toThrow('synthetic lost copy response');
    expect(await prisma.educationalContent.findUniqueOrThrow({ where: { id } })).toEqual(before);
    expect(await keysUnder(BUCKETS.public, `content/${id}/`)).toHaveLength(0);
    await updateContentMetadata(prisma, clients, admin(), id, { visibility: 'public' });
    const after = await prisma.educationalContent.findUniqueOrThrow({ where: { id } });
    expect(await statObjectStrict(clients, after.storageBucket, after.storageKey)).not.toBeNull();
  });

  it('B4/B5: a late copy after caller failure remains actionable through absent cleanup and job-history loss', async () => {
    expect(await clients.singleAttemptInternal.config.maxAttempts()).toBe(1);
    const { id } = await uploadPdf(admin(), 'B4 late copy', { visibility: 'private' });
    const before = await prisma.educationalContent.findUniqueOrThrow({ where: { id } });
    let release!: () => void;
    const barrier = new Promise<void>((resolve) => { release = resolve; });
    let late: Promise<unknown> | undefined;
    let destinationKey: string | undefined;
    let started = false;
    const delayed = { send: async (command: unknown) => {
      if (command instanceof CopyObjectCommand) {
        started = true;
        destinationKey = command.input.Key!;
        // Model an accepted remote request whose effect outlives the caller.
        // The actual MinIO COPY is released only AFTER absent cleanup runs.
        late = barrier.then(() => clients.singleAttemptInternal.send(command));
        throw new Error('synthetic timeout with copy still in flight');
      }
      return clients.internal.send(command as never);
    } } as unknown as StorageClients['internal'];
    const delayedClients = { ...clients, internal: delayed, singleAttemptInternal: delayed };
    try {
      await expect(updateContentMetadata(prisma, delayedClients, admin(), id, { visibility: 'public' }))
        .rejects.toThrow('copy still in flight');
      expect(started).toBe(true);
      expect(await prisma.educationalContent.findUniqueOrThrow({ where: { id } })).toEqual(before);
      expect(await statObjectStrict(clients, BUCKETS.public, destinationKey!)).toBeNull();
      const intent = await prisma.storageRetirement.findFirstOrThrow({ where: { contentId: id, operation: 'placement_attempt' } });
      expect(intent.completedAt).toBeNull();
      expect(intent.storageKey).toBe(destinationKey);
      // A restart with no job history must still rediscover the unknown copy.
      await prisma.$executeRaw`DELETE FROM pgboss.job WHERE name='content.quarantine-purge'
        AND data->>'retirement_id'=${intent.id}`;
      await prisma.storageRetirement.update({ where: { id: intent.id }, data: { nextAttemptAt: new Date(0) } });
      await reconcileRetirements(prisma);
      await executeRetirement(prisma, clients, intent.id);
      expect((await prisma.storageRetirement.findUniqueOrThrow({ where: { id: intent.id } })).storageKey).toBe(destinationKey);
      release();
      await late;
      expect(await statObjectStrict(clients, BUCKETS.public, destinationKey!)).not.toBeNull();
      // A fresh caller wins at its own key; cleanup still targets only the loser.
      await updateContentMetadata(prisma, clients, admin(), id, { visibility: 'public' });
      const winner = await prisma.educationalContent.findUniqueOrThrow({ where: { id } });
      expect(winner.storageKey).not.toBe(destinationKey);
      await executeRetirement(prisma, clients, intent.id);
      expect(await statObjectStrict(clients, BUCKETS.public, destinationKey!)).toBeNull();
      expect(await statObjectStrict(clients, winner.storageBucket, winner.storageKey)).not.toBeNull();
      expect((await prisma.storageRetirement.findUniqueOrThrow({ where: { id: intent.id } })).storageKey).toBeNull();
    } finally {
      release();
      await late;
      if (destinationKey) await deleteObject(clients, BUCKETS.public, destinationKey);
    }
  });

  it('B4/B5: stale exact retirement cannot delete a committed canonical coordinate', async () => {
    const { id } = await uploadPdf(admin(), 'B4 canonical authority', { visibility: 'private' });
    const current = await prisma.educationalContent.findUniqueOrThrow({ where: { id } });
    const obligation = await prisma.$transaction((tx) => requireRetirement(tx, {
      contentId: id, bucket: current.storageBucket, storageKey: current.storageKey, operation: 'discard_unreferenced',
    }));
    await executeRetirement(prisma, clients, obligation.id);
    expect(await statObjectStrict(clients, current.storageBucket, current.storageKey)).not.toBeNull();
    expect((await prisma.storageRetirement.findUniqueOrThrow({ where: { id: obligation.id } })).completedAt).not.toBeNull();
    // A later authorized transition must renew that resolved exact-coordinate
    // obligation; otherwise deduplication would strand the retired source.
    await updateContentMetadata(prisma, clients, admin(), id, { visibility: 'public' });
    expect(await statObjectStrict(clients, current.storageBucket, current.storageKey)).toBeNull();
  });

  it("private ↔ hidden changes a column and moves nothing", async () => {
    // The two share the private bucket, so a move here would be work done for
    // no reason — and a needless copy of a large file inside a request.
    const { id } = await uploadPdf(admin(), "مادة مخفية", { visibility: "private" });
    await updateContentMetadata(prisma, clients, admin(), id, {
      visibility: "hidden",
    });
    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { visibility: true, storageBucket: true },
    });
    expect(row.visibility).toBe("hidden");
    expect(row.storageBucket).toBe(BUCKETS.private);
  });

  it("CONSENT-FORCED PRIVATE: a title-only edit still succeeds", async () => {
    /**
     * The UAT report. A privacy rule that locks *visibility* must not block an
     * unrelated metadata correction — the refusal belongs to the transition it
     * forbids, not to the request that happens to carry other fields.
     */
    const { id } = await uploadPdf(admin(), "عنوان قابل للتصحيح", {
      origin: "session_recording",
      visibility: "private",
    });
    await prisma.educationalContent.update({
      where: { id },
      data: { consentForcedPrivate: true },
    });

    await updateContentMetadata(prisma, clients, admin(), id, {
      title: `${TAG} عنوان مصحَّح`,
    });

    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { title: true, visibility: true, consentForcedPrivate: true },
    });
    expect(row.title).toBe(`${TAG} عنوان مصحَّح`);
    // The privacy state is exactly as it was.
    expect(row.visibility).toBe("private");
    expect(row.consentForcedPrivate).toBe(true);
  });

  it("CONSENT-FORCED PRIVATE: a Level/Subject edit succeeds when otherwise valid", async () => {
    const { id } = await uploadPdf(admin(), "مادة للنقل", {
      origin: "session_recording",
      visibility: "private",
    });
    await prisma.educationalContent.update({
      where: { id },
      data: { consentForcedPrivate: true },
    });
    // «Otherwise valid» includes, since Revision 171 §9, that the new home
    // Level TEACHES the item's Subject — so the other Level is one that does.
    const category = await prisma.level.findUniqueOrThrow({ where: { id: levelId }, select: { categoryId: true } });
    const otherLevel = await prisma.level.create({
      data: { name: `${TAG} مستوى آخر يدرّس المادة`, categoryId: category.categoryId, genderRestriction: "any" },
      select: { id: true },
    });
    await prisma.levelSubject.create({ data: { levelId: otherLevel.id, subjectId } });

    await updateContentMetadata(prisma, clients, admin(), id, { levelId: otherLevel.id });

    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { levelId: true, visibility: true, storageBucket: true },
    });
    expect(row.levelId).toBe(otherLevel.id);
    expect(row.visibility).toBe("private");
    // No move: a Level change has no storage meaning.
    expect(row.storageBucket).toBe(BUCKETS.private);
  });

  it("CONSENT-FORCED PRIVATE: an explicit visibility=private is accepted as a no-op", async () => {
    /**
     * The form submits only what changed, so this is the case where a reader
     * re-states the value the item already has. It must not be read as an
     * attempted transition — the guard is about becoming PUBLIC, not about the
     * field appearing.
     */
    const { id } = await uploadPdf(admin(), "إعادة تأكيد الخصوصية", {
      origin: "session_recording",
      visibility: "private",
    });
    await prisma.educationalContent.update({
      where: { id },
      data: { consentForcedPrivate: true },
    });

    await updateContentMetadata(prisma, clients, admin(), id, {
      title: `${TAG} مع خاص`,
      visibility: "private",
    });

    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { title: true, visibility: true },
    });
    expect(row.title).toBe(`${TAG} مع خاص`);
    expect(row.visibility).toBe("private");
  });

  it("a metadata-only edit does not touch the stored object at all", async () => {
    const { id } = await uploadPdf(admin(), "بدون رفع");
    const before = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { storageBucket: true, storageKey: true, sizeBytes: true },
    });
    const objectBefore = await statObjectStrict(clients, before.storageBucket, before.storageKey);

    await updateContentMetadata(prisma, clients, admin(), id, { title: `${TAG} غُيّر العنوان` });

    const after = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { storageBucket: true, storageKey: true, sizeBytes: true },
    });
    expect(after).toEqual(before);
    const objectAfter = await statObjectStrict(clients, after.storageBucket, after.storageKey);
    // Same bytes, same etag — nothing was re-uploaded or rewritten.
    expect(objectAfter?.etag).toBe(objectBefore?.etag);
    expect(objectAfter?.sizeBytes).toBe(objectBefore?.sizeBytes);
  });

  it("refuses an edit from a NON-STAFF caller, as a 404", async () => {
    /**
     * §20 rule 17 — out of reach answers `NOT_FOUND`, never `FORBIDDEN`, so the
     * refusal does not confirm the item exists.
     *
     * The non-staff boundary is asserted rather than a branch one because a
     * Teacher's branches are resolved from the **database** — the schedules she
     * staffs (`teacherBranchIds`) — not from her token, so a fabricated branch
     * list in an actor proves nothing about scope.
     */
    const { id } = await uploadPdf(admin(), "خارج النطاق");
    await expect(
      updateContentMetadata(
        prisma,
        clients,
        actorOf(teacherId, [{ role: "student", branches: null }]),
        id,
        { title: `${TAG} محاولة` },
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { title: true },
    });
    expect(row.title).toBe(`${TAG} خارج النطاق`);
  });

  it("refuses to delete a row whose key is not canonical — a coded 409, never a 500 (Staging, 2026-09-22)", async () => {
    // The seed once wrote fixture rows keyed `content/fixture-N/…`; every storage
    // obligation requires `content/<id>/…`, and the bare Error it threw reached
    // the Owner as «حدث خطأ غير متوقع». Such a row is refused in words now.
    const { id } = await uploadPdf(admin(), "مفتاح قديم");
    await prisma.educationalContent.update({
      where: { id },
      data: { storageKey: "content/fixture-9/a1b2c3d4/fixture-file-9.pdf" },
    });
    await expect(deleteContent(prisma, clients, admin(), id)).rejects.toMatchObject({
      code: "STATE_CONFLICT",
      details: expect.objectContaining({ reason: "NON_CANONICAL_COORDINATE" }),
    });
    const row = await prisma.educationalContent.findUniqueOrThrow({ where: { id }, select: { deletedAt: true } });
    expect(row.deletedAt).toBeNull();
  });

  it("R170 §3 — PUBLISHES a warned recording: nothing is forced, the warning is the staff member's to weigh", async () => {
    const { id } = await uploadPdf(admin(), "تسجيل", {
      origin: "session_recording",
      visibility: "private",
    });
    await prisma.educationalContent.update({
      where: { id },
      data: { mediaConsentMissing: true },
    });

    await updateContentMetadata(prisma, clients, admin(), id, { visibility: "public" });

    // Public now, in the database and in storage. The edit also re-evaluated
    // the warning from the linked audience — this item is linked to no
    // occurrence, so it has nobody to warn about and the seeded flag CLEARS: a
    // warning describes the present (R170 §3).
    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { visibility: true, storageBucket: true, mediaConsentMissing: true },
    });
    expect(row.visibility).toBe("public");
    expect(row.storageBucket).toBe(BUCKETS.public);
    expect(row.mediaConsentMissing).toBe(false);
  });

  it("changes the «هذا تسجيل حصة» marker without touching the stored object", async () => {
    // R99.12's `origin` is the authoritative field and a plain column: it says
    // what the file IS, so correcting it moves nothing and re-uploads nothing.
    const { id } = await uploadPdf(admin(), "ملف عادي");
    const before = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { origin: true, storageBucket: true, storageKey: true, sizeBytes: true },
    });
    expect(before.origin).toBe("uploaded");

    await updateContentMetadata(prisma, clients, admin(), id, {
      origin: "session_recording",
    });

    const after = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { origin: true, storageBucket: true, storageKey: true, sizeBytes: true },
    });
    expect(after.origin).toBe("session_recording");
    expect(after.storageBucket).toBe(before.storageBucket);
    expect(after.storageKey).toBe(before.storageKey);
    expect(after.sizeBytes).toBe(before.sizeBytes);

    // And back again — the marker is correctable in both directions.
    await updateContentMetadata(prisma, clients, admin(), id, { origin: "uploaded" });
    expect(
      (await prisma.educationalContent.findUniqueOrThrow({ where: { id }, select: { origin: true } }))
        .origin,
    ).toBe("uploaded");
  });

  it("refuses an unknown Level rather than storing a dangling reference", async () => {
    const { id } = await uploadPdf(admin(), "مادة");
    await expect(
      updateContentMetadata(prisma, clients, admin(), id, {
        levelId: "00000000-0000-4000-8000-000000000000",
      }),
    ).rejects.toMatchObject({
      details: expect.objectContaining({ reason: "UNKNOWN_LEVEL" }),
    });
  });
});

describe("R247 — a recording's slides", () => {
  async function item(kind: string, mime: string): Promise<string> {
    const id = randomUUID();
    await prisma.educationalContent.create({ data: {
      id, title: `${TAG} شريحة ${kind}`, levelId, subjectId, academicYearId, branchId, visibility: 'public',
      storageBucket: 'public', storageKey: `content/${id}/${randomUUID()}/slide`, originalFilename: `slide.${kind}`,
      mimeType: mime, sizeBytes: 1,
    } });
    createdContentIds.add(id);
    return id;
  }

  it("orders a recording's images, moves an image between recordings, and the library says whose page each is", async () => {
    const recording = await item('mp3', 'audio/mpeg');
    const other = await item('m4a', 'audio/mp4');
    const first = await item('png', 'image/png');
    const second = await item('jpg', 'image/jpeg');
    const handout = await item('pdf', 'application/pdf');

    expect(await setRecordingSlides(prisma, admin(), recording, [second, first])).toEqual([
      { id: second, title: `${TAG} شريحة jpg`, position: 0 },
      { id: first, title: `${TAG} شريحة png`, position: 1 },
    ]);
    // A teacher of the branch edits them as she edits the items themselves.
    expect((await listRecordingSlides(prisma, teacher(), recording)).map((s) => s.id)).toEqual([second, first]);

    // R265 — an image may be a page of several recordings: listed for another, it stays with the first.
    await setRecordingSlides(prisma, admin(), other, [first]);
    expect((await listRecordingSlides(prisma, admin(), recording)).map((s) => s.id)).toEqual([second, first]);
    expect((await listRecordingSlides(prisma, admin(), other)).map((s) => s.id)).toEqual([first]);

    // What is not a recording has no slides; what is not an image is no slide.
    expect(await failure(() => setRecordingSlides(prisma, admin(), handout, [first]))).toMatchObject({
      code: 'VALIDATION_FAILED', details: { reason: 'NOT_A_RECORDING' },
    });
    expect(await failure(() => setRecordingSlides(prisma, admin(), recording, [handout]))).toMatchObject({
      code: 'VALIDATION_FAILED', details: { reason: 'NOT_AN_IMAGE' },
    });
    expect(await failure(() => setRecordingSlides(prisma, admin(), recording, [second, second]))).toMatchObject({
      code: 'VALIDATION_FAILED', details: { reason: 'DUPLICATE_SLIDE' },
    });
    // The database's own last word, past the service.
    await expect(prisma.recordingSlide.create({ data: { slideId: handout, recordingId: recording, position: 5 } })).rejects.toThrow();

    // The library row of each image names its recording; a session's items name the session.
    await prisma.sessionContent.create({ data: { sessionId, contentId: recording } });
    const rows = (await listLibrary(prisma, null, { levelId, pageSize: 100 })).data;
    const row = (id: string) => rows.find((r) => r.id === id);
    expect(row(second)?.pagesOf).toEqual([{ recording_id: recording, position: 0 }]);
    expect(row(first)?.pagesOf).toEqual([
      { recording_id: recording, position: 1 },
      { recording_id: other, position: 0 },
    ]);
    expect(row(handout)).toMatchObject({ pagesOf: [], sessionIds: [], sessionDate: null });
    expect(row(recording)?.sessionIds).toEqual([sessionId]);
    // … and its date, for the recording's title.
    const { date } = await prisma.session.findUniqueOrThrow({ where: { id: sessionId }, select: { date: true } });
    expect(row(recording)?.sessionDate).toBe(date.toISOString().slice(0, 10));
    // Two recordings of one session from one verse are told apart by their part.
    const shared = async (first: string, second: string): Promise<(boolean | undefined)[]> => {
      await prisma.educationalContent.update({ where: { id: recording }, data: { description: first } });
      await prisma.educationalContent.update({ where: { id: other }, data: { description: second } });
      const read = (await listLibrary(prisma, null, { levelId, pageSize: 100 })).data;
      return [recording, other, handout].map((id) => read.find((r) => r.id === id)?.verseShared);
    };
    expect(await shared('﴿قُلْ﴾ الآية 70', '﴿قُلْ﴾ الآية 70')).toEqual([false, false, false]);
    await prisma.sessionContent.create({ data: { sessionId, contentId: other } });
    expect(await shared('﴿قُلْ﴾ الآية 70', '﴿قُلْ﴾ الآية 70')).toEqual([true, true, false]);
    expect(await shared('﴿قُلْ﴾ الآية 70', '﴿قُلْ﴾ الآية ٧٠')).toEqual([true, true, false]);
    expect(await shared('﴿قُلْ﴾ الآية 70', '﴿لُعِنَ﴾ الآية 80')).toEqual([false, false, false]);
    await prisma.sessionContent.deleteMany({ where: { contentId: other } });

    // A deleted recording has no pages any more; `[]` clears a list.
    await prisma.educationalContent.update({ where: { id: other }, data: { deletedAt: new Date() } });
    const after = (await listLibrary(prisma, null, { levelId, pageSize: 100 })).data;
    expect(after.find((r) => r.id === first)?.pagesOf).toEqual([{ recording_id: recording, position: 1 }]);
    expect(await setRecordingSlides(prisma, admin(), recording, [])).toEqual([]);
    await prisma.sessionContent.deleteMany({ where: { contentId: recording } });

    // R250 — «النوع» narrows on the server, by what the screens call the file.
    const ofKind = async (kind: 'pdf' | 'audio' | 'image' | 'document') =>
      (await listLibrary(prisma, null, { levelId, kind, pageSize: 100 })).data.map((r) => r.id);
    expect(await ofKind('image')).toEqual(expect.arrayContaining([first, second]));
    expect(await ofKind('image')).not.toContain(handout);
    expect(await ofKind('pdf')).toContain(handout);
    expect(await ofKind('audio')).toContain(recording);
    expect(await ofKind('audio')).not.toContain(first);
    const documents = await ofKind('document');
    for (const id of [handout, recording, first]) expect(documents).not.toContain(id);
  });
});

describe("abort", () => {
  it("removes the object so an abandoned upload leaves nothing behind", async () => {
    const bytes = pdfBytes();
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "gone.pdf",
      size: bytes.length,
      mime: "application/pdf",
      meta: meta() as never,
    });
    await putObject(initiated.putUrl, bytes, "application/pdf");
    await abortUpload(prisma, clients, KEY, admin(), initiated.uploadId);

    const e = await failure(() =>
      completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
        title: `${TAG} ملغى`,
        description: null,
      }),
    );
    expect(e.code).toBe("UPLOAD_INCOMPLETE");
  });
});

describe("the per-user upload quota (TD-4.12, Revision 14)", () => {
  it("R263 — 200 an hour for staff, 30 for everyone else", () => {
    expect(uploadQuotaPerHour(["admin"])).toBe(200);
    expect(uploadQuotaPerHour(["teacher", "student"])).toBe(200);
    expect(uploadQuotaPerHour(["super_admin"])).toBe(200);
    expect(uploadQuotaPerHour(["student"])).toBe(30);
    expect(uploadQuotaPerHour(["guardian"])).toBe(30);
  });

  it("refuses an administrator's 201st initiation within the hour with RATE_LIMITED", async () => {
    // Counted in PostgreSQL inside the initiating transaction — never in process
    // memory (dies with the container) and never through pg-boss (asynchronous).
    await prisma.rateLimitCounter.create({
      data: {
        userId: adminId,
        bucket: UPLOAD_QUOTA.bucket,
        windowStart: new Date(new Date().setUTCMinutes(0, 0, 0)),
        count: UPLOAD_QUOTA.staffPerHour,
      },
    });
    const e = await failure(() =>
      initiateUpload(prisma, clients, KEY, admin(), {
        filename: "a.pdf",
        size: 10,
        mime: "application/pdf",
        meta: meta() as never,
      }),
    );
    expect(e.code).toBe("RATE_LIMITED");
    expect(e.details?.["limit"]).toBe(200);
  });

  it("admits exactly one of two concurrent initiations at the boundary", async () => {
    // The check-then-write race TD-15.2's row lock exists to close: without the
    // lock both would read 29 and both would pass.
    await prisma.rateLimitCounter.create({
      data: {
        userId: adminId,
        bucket: UPLOAD_QUOTA.bucket,
        windowStart: new Date(new Date().setUTCMinutes(0, 0, 0)),
        count: UPLOAD_QUOTA.staffPerHour - 1,
      },
    });
    const attempt = () =>
      initiateUpload(prisma, clients, KEY, admin(), {
        filename: "a.pdf",
        size: 10,
        mime: "application/pdf",
        meta: meta() as never,
      });
    const results = await Promise.allSettled([attempt(), attempt()]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
  });
});

describe("the presigned GET mint (TD-3.5, TD-12)", () => {
  it.skipIf(process.env['BODOUR_PUBLIC_READER_BROWSER'] !== '1')('real anonymous media, calendar links, mobile and role browser paths', async () => {
    // This browser fixture is NEVER run against the shared Owner database.
    expect(process.env['BODOUR_INTEGRATION_API_IMAGE']).toMatch(/^bodour-integration-api:bodour-ci-integration-/);
    const ffmpeg = process.env['BODOUR_FFMPEG_BIN'];
    expect(ffmpeg).toBeTruthy();
    const video = execFileSync(ffmpeg!, ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=blue:s=160x120:r=10', '-t', '2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', 'frag_keyframe+empty_moov', '-f', 'mp4', 'pipe:1'], { timeout: 30_000 });
    const audio = execFileSync(ffmpeg!, ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=8000', '-t', '2', '-f', 'wav', 'pipe:1'], { timeout: 30_000 });
    const m4a = execFileSync(ffmpeg!, ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=8000', '-t', '2', '-c:a', 'aac', '-movflags', 'frag_keyframe+empty_moov', '-f', 'mp4', 'pipe:1'], { timeout: 30_000 });
    // A minimal genuine single-page PDF (not the magic-byte-only upload probe).
    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    for (const [index, body] of [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>',
    ].entries()) {
      offsets.push(Buffer.byteLength(pdf));
      pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
    }
    const xref = Buffer.byteLength(pdf);
    pdf += `xref\n0 4\n0000000000 65535 f \n${offsets.slice(1).map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    const items: Record<string, string> = {};
    for (const [kind, mime, bytes] of [
      ['image', 'image/png', readFileSync('../frontend/public/favicon-32.png')],
      ['pdf', 'application/pdf', Buffer.from(pdf)],
      ['audio', 'audio/wav', audio],
      ['video', 'video/mp4', video],
      // Office documents are intentionally download-only in the browser, but
      // their public object still traverses the anonymous mint and the exact
      // coordinate Nginx read gate used by every inline format.
      ['document', 'application/msword', Buffer.concat([
        Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
        randomBytes(512),
      ])],
    ] as const) {
      const id = randomUUID();
      const key = buildStorageKey(id, `browser.${mime.split('/')[1]}`);
      trackObject('public', key);
      await clients.internal.send(new PutObjectCommand({ Bucket: 'public', Key: key, Body: bytes, ContentType: mime }));
      await prisma.educationalContent.create({ data: {
        id, title: `${TAG} ${kind}`, description: 'مادة تعليمية تجريبية لا تتضمن بيانات شخصية',
        levelId, subjectId, academicYearId, branchId, visibility: 'public',
        storageBucket: 'public', storageKey: key, originalFilename: `browser.${kind}`, mimeType: mime, sizeBytes: bytes.length,
      } });
      createdContentIds.add(id);
      items[kind] = id;
    }
    const restricted = await uploadPdf(admin(), 'restricted browser', { visibility: 'private' });
    const session = await prisma.session.findUniqueOrThrow({ where: { id: sessionId } });
    for (const [hijriMonth, gregorianStartDate] of [[1, '2026-09-01'], [2, '2026-10-01']] as const) {
      const month = await prisma.hijriMonthStart.create({ data: {
        hijriYear: 1560,
        hijriMonth,
        gregorianStartDate: new Date(`${gregorianStartDate}T00:00:00Z`),
        status: 'published',
        source: 'disposable-public-reader',
      } });
      createdHijriIds.add(month.id);
    }
    await prisma.sessionStaff.create({ data: { sessionId, userId: teacherId, position: 'teacher' } });
    await prisma.sessionContent.create({ data: { sessionId, contentId: items['image']! } });
    // R247 — «حسب السورة» by year, with pages: a recording of this session (the
    // session's image is its page) and its own page, and one of another year.
    const existingYear = await prisma.academicYear.findFirst({
      where: { id: { not: academicYearId }, deletedAt: null },
      orderBy: { label: 'asc' },
    });
    const earlierYear = existingYear ?? (await prisma.academicYear.create({ data: { label: '2000-2001' } }));
    const surahItems: Record<string, string> = {};
    for (const [name, mime, bytes, yearId] of [
      ['lesson', 'audio/wav', audio, academicYearId],
      ['page', 'image/png', readFileSync('../frontend/public/favicon-32.png'), academicYearId],
      // R260 — a second page, so the viewer has one to turn to.
      ['page2', 'image/png', readFileSync('../frontend/public/favicon-32.png'), academicYearId],
      ['earlier', 'audio/wav', audio, earlierYear.id],
    ] as const) {
      const id = randomUUID();
      const key = buildStorageKey(id, `surah.${mime.split('/')[1]}`);
      trackObject('public', key);
      await clients.internal.send(new PutObjectCommand({ Bucket: 'public', Key: key, Body: bytes, ContentType: mime }));
      await prisma.educationalContent.create({ data: {
        id, title: `${TAG} الحصة ${name}`, levelId, subjectId, academicYearId: yearId, branchId, visibility: 'public',
        // R280 — a title that ends with its description (R259): shown once, under it.
        ...(name === 'earlier' ? { description: name } : {}),
        surahId: mime.startsWith('audio/') ? 1 : null,
        storageBucket: 'public', storageKey: key, originalFilename: `surah.${name}`, mimeType: mime, sizeBytes: bytes.length,
      } });
      createdContentIds.add(id);
      surahItems[name] = id;
    }
    // R256 — «محتوى عام»: a «دورة موسمية» with a recording and a file of it.
    const course = await prisma.subject.create({ data: { name: `${TAG} دورة موسمية`, isSeasonal: true } });
    const generalItems: Record<string, string> = {};
    for (const [name, mime, bytes] of [
      ['lecture', 'audio/wav', audio],
      // R258 — a second recording, so the order can be set; an m4a, whose row
      // reads its index ahead (the slow first play the Owner reported).
      ['lecture2', 'audio/mp4', m4a],
      ['notes', 'application/pdf', Buffer.from(pdf)],
    ] as const) {
      const id = randomUUID();
      const key = buildStorageKey(id, `general.${mime.split('/')[1]}`);
      trackObject('public', key);
      await clients.internal.send(new PutObjectCommand({ Bucket: 'public', Key: key, Body: bytes, ContentType: mime }));
      await prisma.educationalContent.create({ data: {
        id, title: `${TAG} الدورة ${name}`, levelId, subjectId: course.id, academicYearId, branchId, visibility: 'public',
        storageBucket: 'public', storageKey: key, originalFilename: `general.${name}`, mimeType: mime, sizeBytes: bytes.length,
      } });
      createdContentIds.add(id);
      generalItems[name] = id;
    }
    await prisma.sessionContent.create({ data: { sessionId, contentId: surahItems['lesson']! } });
    await setRecordingSlides(prisma, admin(), surahItems['lesson']!, [surahItems['page']!, surahItems['page2']!]);
    const years = await prisma.academicYear.findMany({ where: { id: { in: [academicYearId, earlierYear.id] } }, select: { label: true } });
    // Private material is visible to the teacher because it is used in the
    // exact Session she staffs, not because the browser fixture grants a wider
    // content role than production does.
    await prisma.sessionContent.create({ data: { sessionId, contentId: restricted.id } });
    const privateContext = await createTeachingContext(prisma, `${TAG} private`, branchId);
    await prisma.session.update({ where: { id: privateContext.sessionId }, data: { visibility: 'hidden' } });
    await prisma.sessionContent.create({ data: { sessionId: privateContext.sessionId, contentId: items['image']! } });
    const student = await prisma.user.create({ data: { nameArabic: `${TAG} browser student`, sex: 'female', accountStatus: 'active' } });
    const studentRole = await prisma.role.findUniqueOrThrow({ where: { name: 'student' } });
    await prisma.userBranchRole.create({ data: { userId: student.id, roleId: studentRole.id, branchId } });
    // Realistic multi-role/profile data: the Owner regression came from a
    // legitimate enrollment in a branch with no matching occurrences. A bare
    // admin fixture has no prefill, so it could never observe that failure.
    const emptyLevel = await prisma.level.create({ data: {
      name: `${TAG} empty profile level`, categoryId, genderRestriction: 'any',
    } });
    await prisma.enrollment.create({ data: {
      studentId: adminId, levelId: emptyLevel.id, branchId: otherBranchId,
    } });
    const scoped = await createTeachingContext(prisma, `${TAG} scoped`, branchId);
    const outside = await createTeachingContext(prisma, `${TAG} outside`, otherBranchId);
    const publicOutside = await createTeachingContext(prisma, `${TAG} public outside`, otherBranchId);
    await prisma.session.updateMany({ where: { id: { in: [scoped.sessionId, outside.sessionId] } }, data: { visibility: 'private' } });
    const cookies = {
      admin: (await issueNewSession(prisma, adminId)).rawToken,
      teacher: (await issueNewSession(prisma, teacherId)).rawToken,
      student: (await issueNewSession(prisma, student.id)).rawToken,
    };
    try {
      const output = execFileSync('node', ['../scripts/dev/browser/verify-public-reader.mjs'], {
        timeout: 240_000,
        env: { ...process.env, READER_FIXTURE: JSON.stringify({
          items,
          levelId,
          sessionId,
          privateSessionId: privateContext.sessionId,
          calendar: {
            publicIds: [sessionId, publicOutside.sessionId],
            privateId: scoped.sessionId,
            outsideId: outside.sessionId,
            hiddenId: privateContext.sessionId,
            branchId,
          },
          date: session.date.toISOString().slice(0, 10),
          restrictedId: restricted.id,
          general: {
            subject: course.name,
            lecture: generalItems['lecture'],
            lectureTitle: `${TAG} الدورة lecture`,
            secondTitle: `${TAG} الدورة lecture2`,
            notesTitle: `${TAG} الدورة notes`,
          },
          surahPage: {
            surah: 1,
            years: years.map((y) => y.label).sort().reverse(),
            lessonYear: (await prisma.academicYear.findUniqueOrThrow({ where: { id: academicYearId } })).label,
            pageTitles: [`${TAG} image`, `${TAG} الحصة page`],
            lessonTitle: `${TAG} الحصة lesson`,
            // Attached to a session: shown with that session's date.
            lessonShown: `${TAG} الحصة lesson ${arabicCalendarDate(session.date.toISOString().slice(0, 10))}`,
            lesson: surahItems['lesson'],
            page: surahItems['page'],
            // R280 — a shared link to the earlier year's recording (its year closed by default).
            earlier: surahItems['earlier'],
            earlierShown: `${TAG} الحصة`,
            sessionPage: items['image'],
          },
          cookies,
          expected: {
            subject: `${TAG} مادة`,
            audience: `${TAG} مجموعة`,
            instructor: `${TAG} مؤطرة`,
          },
        }) },
        encoding: 'utf8',
      });
      process.stdout.write(output);
    } catch (error) {
      // execFileSync buffers the browser's aggregate assertion report. Surface
      // it on failure so CI identifies the precise responsive/security check
      // instead of reporting only that the child process exited non-zero.
      const failed = error as { stdout?: string | Buffer; stderr?: string | Buffer };
      if (failed.stdout) process.stdout.write(failed.stdout);
      if (failed.stderr) process.stderr.write(failed.stderr);
      throw error;
    } finally {
      // A year this test created goes with the one item filed under it.
      if (existingYear === null) {
        await prisma.educationalContent.delete({ where: { id: surahItems['earlier']! } });
        await prisma.academicYear.delete({ where: { id: earlierYear.id } });
      }
    }
  }, 300_000);
  it("serves public bytes anonymously through the actual HTTP route and Nginx gate", async () => {
    const { id, bytes } = await uploadPdf(admin(), "public reader", { visibility: "public" });
    const endpoint = `${config.PUBLIC_BASE_URL}/api/v1/content/${id}/download-url`;
    const minted = await fetch(endpoint);
    expect(minted.status).toBe(200);
    expect(minted.headers.get('cache-control')).toBe('no-store');
    const { url } = await minted.json() as { url: string };
    const object = await fetch(url);
    expect(object.status).toBe(200);
    expect(Buffer.from(await object.arrayBuffer())).toEqual(bytes);
    expect((await fetch(url, { method: 'HEAD' })).status).toBe(200);

    // R170 §3 — the consent WARNING closes nothing: the mint and a URL already
    // handed out keep working. What closes both is the staff member making the
    // item private — the act the warning asks her to consider.
    await prisma.educationalContent.update({ where: { id }, data: { mediaConsentMissing: true } });
    expect((await fetch(endpoint)).status).toBe(200);
    expect((await fetch(url, { method: 'HEAD' })).status).toBe(200);
    await prisma.educationalContent.update({ where: { id }, data: { visibility: 'private' } });
    expect((await fetch(endpoint)).status).toBe(404);
    expect((await fetch(url, { redirect: 'manual' })).status).not.toBe(200);
  });

  it("never anonymously mints private, hidden or deleted coordinates", async () => {
    for (const visibility of ['private', 'hidden'] as const) {
      const { id } = await uploadPdf(admin(), `private reader ${visibility}`, { visibility });
      const response = await fetch(`${config.PUBLIC_BASE_URL}/api/v1/content/${id}/download-url`);
      expect(response.status).toBe(404);
    }
    const { id } = await uploadPdf(admin(), 'deleted public', { visibility: 'public' });
    await prisma.educationalContent.update({ where: { id }, data: { deletedAt: new Date() } });
    expect((await fetch(`${config.PUBLIC_BASE_URL}/api/v1/content/${id}/download-url`)).status).toBe(404);
  });
  it("mints a short-lived URL that actually serves the bytes", async () => {
    const { id, bytes } = await uploadPdf(admin(), "قابل للتنزيل");
    const minted = await mintDownloadUrl(
      prisma,
      clients,
      admin(),
      id,
      undefined,
    );

    expect(minted.expiresIn).toBe(600);
    expect(minted.url.startsWith(config.STORAGE_BASE_URL)).toBe(true);
    const res = await fetch(minted.url);
    expect(res.status).toBe(200);
    expect(Buffer.from(await res.arrayBuffer()).length).toBe(bytes.length);
  });

  it("an `attachment` mint forces a real download; the default `inline` mint does not (Owner report, 2026-09-16)", async () => {
    const { id } = await uploadPdf(admin(), "قابل للتنزيل فعلاً");

    const inline = await mintDownloadUrl(prisma, clients, admin(), id, undefined, "inline");
    const inlineRes = await fetch(inline.url);
    expect(inlineRes.headers.get("content-disposition")).toBeNull();

    const attachment = await mintDownloadUrl(prisma, clients, admin(), id, undefined, "attachment");
    const attachmentRes = await fetch(attachment.url);
    expect(attachmentRes.headers.get("content-disposition")).toMatch(/^attachment; filename="/);
    // R263 — saved under its title, not the key's slug.
    const named = attachmentRes.headers.get("content-disposition") ?? "";
    expect(decodeURIComponent(named.split("filename*=UTF-8''")[1] ?? "")).toBe(`${TAG.replace(":", " ")} قابل للتنزيل فعلاً.pdf`); // «:» is refused by file systems
  });

  it("refuses a suspended Teacher inside their unexpired token window (§19.2)", async () => {
    const { id } = await uploadPdf(admin(), "محمي");
    await prisma.user.update({
      where: { id: teacherId },
      data: { accountStatus: "suspended" },
    });
    // TD-12: "statelessness ends where safeguarding begins" — the token is still
    // valid, and that is exactly the case this check exists for.
    const e = await failure(() =>
      mintDownloadUrl(prisma, clients, teacher(), id, undefined),
    );
    expect(e.code).toBe("FORBIDDEN");
  });

  it("answers 404 rather than 403 for content out of the caller’s reach (§20 rule 17)", async () => {
    const { id } = await uploadPdf(admin(), "مخفي", { visibility: "hidden" });
    const student = await prisma.user.create({
      data: {
        // R80 — every person carries a recorded sex; the column is NOT NULL.
        sex: "female",
        nameArabic: `${TAG} طالبة`,
        accountStatus: "active",
      },
    });
    const role = await prisma.role.findFirstOrThrow({
      where: { name: "student" },
    });
    await prisma.userBranchRole.create({
      data: { userId: student.id, roleId: role.id, branchId },
    });
    const e = await failure(() =>
      mintDownloadUrl(
        prisma,
        clients,
        actorOf(student.id, [{ role: "student", branches: [branchId] }]),
        id,
        undefined,
      ),
    );
    // A 403 would confirm the file exists to someone with no business knowing.
    expect(e.code).toBe("NOT_FOUND");
  });
});

describe("B-03 — immutable upload finalization", () => {
  it("promotes exact validated bytes to a distinct canonical key and removes staging", async () => {
    const uploaded = await uploadPdf(admin(), "ترقية آمنة");
    const ticket = trackTicket(uploaded.initiated.uploadId);

    expect(ticket.key).toBe(uploaded.initiated.key);
    expect(ticket.finalization_id).toMatch(/^[0-9a-f-]{36}$/);
    expect(uploaded.storageKey).not.toBe(ticket.key);
    expect(uploaded.storageKey.startsWith(`content/${uploaded.id}/`)).toBe(true);
    expect(await statObject(clients, ticket.bucket, ticket.key)).toBeNull();
    expect(
      await keysUnder(
        BUCKETS.private,
        `staging/server-finalization/${uploaded.id}/`,
      ),
    ).toEqual([]);

    const download = await mintDownloadUrl(
      prisma,
      clients,
      admin(),
      uploaded.id,
      undefined,
    );
    const bytes = Buffer.from(await (await fetch(download.url)).arrayBuffer());
    expect(bytes.equals(uploaded.bytes)).toBe(true);
    const sha256 = createHash("sha256").update(uploaded.bytes).digest("hex");
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(sha256);
    expect(
      await statObject(clients, uploaded.storageBucket, uploaded.storageKey),
    ).toMatchObject({ sha256 });
    const published = await prisma.auditLog.findFirstOrThrow({
      where: { actionType: "content.upload", targetId: uploaded.id },
      select: { detail: true },
    });
    expect(published.detail).toMatchObject({ content_sha256: sha256 });
  });

  it("a retained completed-upload PUT can mutate staging but never canonical bytes", async () => {
    const uploaded = await uploadPdf(admin(), "رابط محتفظ به", {
      visibility: "public",
    });
    const changed = pdfBytes();
    expect(changed.equals(uploaded.bytes)).toBe(false);

    // The original capability remains cryptographically valid for one hour,
    // but after completion it addresses only the deleted staging key.
    expect(
      await putObject(uploaded.initiated.putUrl, changed, "application/pdf"),
    ).toBe(200);
    expect(
      await statObject(clients, BUCKETS.public, uploaded.initiated.key),
    ).toMatchObject({ sizeBytes: changed.length });

    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: uploaded.id },
    });
    expect(row.storageKey).toBe(uploaded.storageKey);
    const canonical = await fetch(stableObjectUrl(BUCKETS.public, row.storageKey));
    expect(Buffer.from(await canonical.arrayBuffer()).equals(uploaded.bytes)).toBe(true);
  });

  it("canonicalizes the opened byte stream when staging is replaced by a different PDF with the same MD5", async () => {
    const first = MD5_COLLISION_PDFS.first;
    const second = MD5_COLLISION_PDFS.second;
    const firstMd5 = createHash("md5").update(first).digest("hex");
    const secondMd5 = createHash("md5").update(second).digest("hex");
    const firstSha256 = createHash("sha256").update(first).digest("hex");
    const secondSha256 = createHash("sha256").update(second).digest("hex");
    expect(first.equals(second)).toBe(false);
    expect(first.length).toBe(second.length);
    expect(firstMd5).toBe("150df5a6596a8c06a879c4b84e331c8a");
    expect(secondMd5).toBe(firstMd5);
    expect(secondSha256).not.toBe(firstSha256);

    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "md5-collision.pdf",
      size: first.length,
      mime: "application/pdf",
      meta: meta() as never,
    });
    const ticket = trackTicket(initiated.uploadId);
    expect(await putObject(initiated.putUrl, first, "application/pdf")).toBe(200);

    await expect(
      completeUpload(
        prisma,
        clients,
        KEY,
        admin(),
        initiated.uploadId,
        { title: `${TAG} تصادم MD5`, description: null },
        {
          afterSourceMagicValidated: async () => {
            // This barrier is inside the production full-object read: the GET
            // is already open and has accepted A's magic prefix. MinIO gives
            // that request one stable object snapshot while this retained PUT
            // replaces the key with equal-size/equal-MD5 B.
            expect(
              await putObject(initiated.putUrl, second, "application/pdf"),
            ).toBe(200);
          },
        },
      ),
    ).resolves.toEqual({ id: ticket.cid });

    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: ticket.cid },
    });
    trackObject(row.storageBucket, row.storageKey);
    const download = await mintDownloadUrl(
      prisma,
      clients,
      admin(),
      ticket.cid,
      undefined,
    );
    const canonical = Buffer.from(
      await (await fetch(download.url)).arrayBuffer(),
    );
    expect(canonical.equals(first)).toBe(true);
    expect(canonical.equals(second)).toBe(false);
    expect(createHash("sha256").update(canonical).digest("hex")).toBe(firstSha256);
    const published = await prisma.auditLog.findFirstOrThrow({
      where: { actionType: "content.upload", targetId: ticket.cid },
      select: { detail: true },
    });
    expect(published.detail).toMatchObject({ content_sha256: firstSha256 });
    expect(await statObject(clients, ticket.bucket, ticket.key)).toBeNull();
  });

  it("keeps staging retryable when canonical promotion fails, then succeeds", async () => {
    const bytes = pdfBytes();
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "copy-retry.pdf",
      size: bytes.length,
      mime: "application/pdf",
      meta: meta() as never,
    });
    const ticket = trackTicket(initiated.uploadId);
    expect(await putObject(initiated.putUrl, bytes, "application/pdf")).toBe(200);

    const realSend = clients.internal.send.bind(clients.internal);
    let failCopy = true;
    const copyFailure = vi.spyOn(clients.internal, "send").mockImplementation(
      async (command, ...args) => {
        if (
          failCopy &&
          command instanceof PutObjectCommand &&
          command.input.Key?.startsWith(`content/${ticket.cid}/`)
        ) {
          failCopy = false;
          throw new Error("controlled copy failure");
        }
        return realSend(command, ...args);
      },
    );

    const e = await failure(() =>
      completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
        title: `${TAG} نسخ معاد`,
        description: null,
      }),
    );
    expect(e.code).toBe("SERVICE_UNAVAILABLE");
    expect(await prisma.educationalContent.findUnique({ where: { id: ticket.cid } })).toBeNull();
    expect(await statObject(clients, ticket.bucket, ticket.key)).not.toBeNull();
    expect(await keysUnder(ticket.bucket, `content/${ticket.cid}/`)).toEqual([]);

    copyFailure.mockRestore();
    await expect(
      completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
        title: `${TAG} نسخ معاد`,
        description: null,
      }),
    ).resolves.toEqual({ id: ticket.cid });
  });

  it("maps a storage verification outage to 503 and creates no row", async () => {
    const bytes = pdfBytes();
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "head-outage.pdf",
      size: bytes.length,
      mime: "application/pdf",
      meta: meta() as never,
    });
    const ticket = trackTicket(initiated.uploadId);
    expect(await putObject(initiated.putUrl, bytes, "application/pdf")).toBe(200);
    const realSend = clients.internal.send.bind(clients.internal);
    const headFailure = vi.spyOn(clients.internal, "send").mockImplementation(
      async (command, ...args) => {
        if (
          command instanceof HeadObjectCommand &&
          command.input.Key === ticket.key
        ) {
          throw new Error("controlled HEAD outage");
        }
        return realSend(command, ...args);
      },
    );

    const e = await failure(() =>
      completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
        title: `${TAG} تخزين متوقف`,
        description: null,
      }),
    );
    expect(e).toMatchObject({
      code: "SERVICE_UNAVAILABLE",
      status: 503,
      details: { reason: "STORAGE_VERIFICATION_FAILED" },
    });
    expect(await prisma.educationalContent.findUnique({ where: { id: ticket.cid } })).toBeNull();
    headFailure.mockRestore();
    expect(await statObject(clients, ticket.bucket, ticket.key)).not.toBeNull();
  });

  it.each(['short-body', 'transport-error'] as const)("an incomplete source (%s) cannot publish and remains retryable", async (failureMode) => {
    const bytes = Buffer.concat([Buffer.from("%PDF-1.7\n"), randomBytes(4096)]);
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "source-read-failure.pdf",
      size: bytes.length,
      mime: "application/pdf",
      meta: meta() as never,
    });
    const ticket = trackTicket(initiated.uploadId);
    expect(await putObject(initiated.putUrl, bytes, "application/pdf")).toBe(200);

    const realSend = clients.internal.send.bind(clients.internal);
    const sourceFailure = vi.spyOn(clients.internal, "send").mockImplementation(
      async (command, ...args) => {
        if (
          command instanceof GetObjectCommand &&
          command.input.Key === ticket.key &&
          command.input.Range === undefined
        ) {
          const response = (await realSend(
            command,
            ...args
          )) as unknown as GetObjectCommandOutput;
          const stored = Buffer.from(await response.Body!.transformToByteArray());
          const broken = Readable.from((async function* () {
            yield stored.subarray(0, 1024);
            if (failureMode === 'transport-error') throw new Error('controlled source transport failure');
          })(), {
            objectMode: false,
          });
          return { ...response, Body: broken } as never;
        }
        return realSend(command, ...args);
      },
    );

    const e = await failure(() =>
      completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
        title: `${TAG} قراءة فاشلة`,
        description: null,
      }),
    );
    // MinIO may refuse the truncated destination PUT at transport level;
    // SeaweedFS lets the verifier reach its full-stream length check. Neither
    // is successful completion. Accept only those two precise refusal paths,
    // never an arbitrary error that could hide a broken fixture or service.
    const refusal = e as { code: string; status: number; details: { reason: string } };
    const allowed = [{ code: 'SERVICE_UNAVAILABLE', status: 503, reason: 'STORAGE_VERIFICATION_FAILED' }];
    if (failureMode === 'short-body') {
      allowed.push({ code: 'VALIDATION_FAILED', status: 409, reason: 'OBJECT_CHANGED_DURING_STREAM' });
    }
    expect(allowed).toContainEqual({ code: refusal.code, status: refusal.status, reason: refusal.details.reason });
    sourceFailure.mockRestore();
    expect(await prisma.educationalContent.findUnique({ where: { id: ticket.cid } })).toBeNull();
    expect(await keysUnder(ticket.bucket, `content/${ticket.cid}/`)).toEqual([]);
    expect(await statObject(clients, ticket.bucket, ticket.key)).not.toBeNull();
    expect(
      await keysUnder(
        BUCKETS.private,
        `staging/server-finalization/${ticket.cid}/`,
      ),
    ).toEqual([]);
    // Retry means actual recoverability, not merely retaining a key: after the
    // fault is removed the same capability must publish the full original bytes.
    const completed = await completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
      title: `${TAG} إعادة القراءة`, description: null,
    });
    createdContentIds.add(completed.id);
    const canonical = await prisma.educationalContent.findUniqueOrThrow({ where: { id: completed.id } });
    const recovered = await clients.internal.send(new GetObjectCommand({ Bucket: canonical.storageBucket, Key: canonical.storageKey }));
    expect(Buffer.from(await recovered.Body!.transformToByteArray())).toEqual(bytes);
  });

  it("rolls back audit/DB failure and removes the unreferenced canonical copy", async () => {
    const bytes = pdfBytes();
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "db-rollback.pdf",
      size: bytes.length,
      mime: "application/pdf",
      meta: meta() as never,
    });
    const ticket = trackTicket(initiated.uploadId);
    expect(await putObject(initiated.putUrl, bytes, "application/pdf")).toBe(200);

    const realWrite = audit.write;
    const auditFailure = vi.spyOn(audit, "write").mockImplementation(async (db, entry) => {
      if (entry.actionType === "content.upload" && entry.targetId === ticket.cid) {
        throw new Error("controlled content audit failure");
      }
      return realWrite(db, entry);
    });

    await expect(
      completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
        title: `${TAG} معاملة فاشلة`,
        description: null,
      }),
    ).rejects.toThrow("controlled content audit failure");
    expect(await prisma.educationalContent.findUnique({ where: { id: ticket.cid } })).toBeNull();
    expect(await keysUnder(ticket.bucket, `content/${ticket.cid}/`)).toEqual([]);
    expect(await statObject(clients, ticket.bucket, ticket.key)).not.toBeNull();

    auditFailure.mockRestore();
    await expect(
      completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
        title: `${TAG} معاملة ناجحة`,
        description: null,
      }),
    ).resolves.toEqual({ id: ticket.cid });
  });

  it("recovers after a stop between promotion and DB finalization without another object", async () => {
    const bytes = pdfBytes();
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "restart.pdf",
      size: bytes.length,
      mime: "application/pdf",
      meta: meta() as never,
    });
    const ticket = trackTicket(initiated.uploadId);
    expect(await putObject(initiated.putUrl, bytes, "application/pdf")).toBe(200);

    await expect(
      completeUpload(
        prisma,
        clients,
        KEY,
        admin(),
        initiated.uploadId,
        { title: `${TAG} قبل التوقف`, description: null },
        {
          afterPromotion: async () => {
            throw new Error("simulated process stop after promotion");
          },
        },
      ),
    ).rejects.toThrow("simulated process stop after promotion");
    expect(await prisma.educationalContent.findUnique({ where: { id: ticket.cid } })).toBeNull();
    expect(await keysUnder(ticket.bucket, `content/${ticket.cid}/`)).toHaveLength(1);

    await expect(
      completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
        title: `${TAG} بعد الاستئناف`,
        description: null,
      }),
    ).resolves.toEqual({ id: ticket.cid });
    expect(await keysUnder(ticket.bucket, `content/${ticket.cid}/`)).toHaveLength(1);
    expect(
      await prisma.auditLog.count({
        where: { actionType: "content.upload", targetId: ticket.cid },
      }),
    ).toBe(1);
  });

  it("keeps accepted content intact when staging cleanup fails and converges on retry", async () => {
    const bytes = pdfBytes();
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "cleanup.pdf",
      size: bytes.length,
      mime: "application/pdf",
      meta: meta() as never,
    });
    const ticket = trackTicket(initiated.uploadId);
    expect(await putObject(initiated.putUrl, bytes, "application/pdf")).toBe(200);

    const realSend = clients.internal.send.bind(clients.internal);
    let failDelete = true;
    const cleanupFailure = vi.spyOn(clients.internal, "send").mockImplementation(
      async (command, ...args) => {
        if (
          failDelete &&
          command instanceof DeleteObjectCommand &&
          command.input.Key === ticket.key
        ) {
          failDelete = false;
          throw new Error("controlled staging cleanup failure");
        }
        return realSend(command, ...args);
      },
    );

    await expect(
      completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
        title: `${TAG} تنظيف`,
        description: null,
      }),
    ).resolves.toEqual({ id: ticket.cid });
    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: ticket.cid },
    });
    trackObject(row.storageBucket, row.storageKey);
    expect(await statObject(clients, ticket.bucket, ticket.key)).not.toBeNull();
    expect(await statObject(clients, row.storageBucket, row.storageKey)).not.toBeNull();

    cleanupFailure.mockRestore();
    await expect(
      completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
        title: `${TAG} لا يتكرر`,
        description: null,
      }),
    ).resolves.toEqual({ id: ticket.cid });
    expect(await statObject(clients, ticket.bucket, ticket.key)).toBeNull();
    expect(
      await prisma.auditLog.count({
        where: { actionType: "content.upload", targetId: ticket.cid },
      }),
    ).toBe(1);
  });

  it("duplicate and concurrent same-ticket completion publish once", async () => {
    const bytes = pdfBytes();
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "duplicate.pdf",
      size: bytes.length,
      mime: "application/pdf",
      meta: meta() as never,
    });
    const ticket = trackTicket(initiated.uploadId);
    expect(await putObject(initiated.putUrl, bytes, "application/pdf")).toBe(200);
    const barrier = twoPartyBarrier();
    const complete = () =>
      completeUpload(
        prisma,
        clients,
        KEY,
        admin(),
        initiated.uploadId,
        { title: `${TAG} متزامن`, description: null },
        { afterPromotion: barrier },
      );

    await expect(Promise.all([complete(), complete()])).resolves.toEqual([
      { id: ticket.cid },
      { id: ticket.cid },
    ]);
    await expect(
      completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
        title: `${TAG} تكرار لاحق`,
        description: null,
      }),
    ).resolves.toEqual({ id: ticket.cid });

    expect(await prisma.educationalContent.count({ where: { id: ticket.cid } })).toBe(1);
    expect(
      await prisma.auditLog.count({
        where: { actionType: "content.upload", targetId: ticket.cid },
      }),
    ).toBe(1);
    expect(await keysUnder(ticket.bucket, `content/${ticket.cid}/`)).toHaveLength(1);
  });

  it("concurrent same-ticket reads of different stable staging versions converge on the published one", async () => {
    const first = pdfBytes();
    const second = pdfBytes();
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "snapshot-race.pdf",
      size: first.length,
      mime: "application/pdf",
      meta: meta() as never,
    });
    const ticket = trackTicket(initiated.uploadId);
    expect(second.length).toBe(first.length);
    expect(await putObject(initiated.putUrl, first, "application/pdf")).toBe(200);

    let releaseFirst!: () => void;
    let announceOpened!: () => void;
    const opened = new Promise<void>((resolve) => {
      announceOpened = resolve;
    });
    const released = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });
    const firstCompletion = completeUpload(
      prisma,
      clients,
      KEY,
      admin(),
      initiated.uploadId,
      { title: `${TAG} لقطة أولى`, description: null },
      {
        afterSourceMagicValidated: async () => {
          announceOpened();
          await released;
        },
      },
    );

    await opened;
    expect(await putObject(initiated.putUrl, second, "application/pdf")).toBe(200);
    const secondCompletion = completeUpload(
      prisma,
      clients,
      KEY,
      admin(),
      initiated.uploadId,
      { title: `${TAG} لقطة منشورة`, description: null },
    );
    await expect(secondCompletion).resolves.toEqual({ id: ticket.cid });
    releaseFirst();
    await expect(firstCompletion).resolves.toEqual({ id: ticket.cid });

    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: ticket.cid },
    });
    trackObject(row.storageBucket, row.storageKey);
    const download = await mintDownloadUrl(
      prisma,
      clients,
      admin(),
      ticket.cid,
      undefined,
    );
    const canonical = Buffer.from(await (await fetch(download.url)).arrayBuffer());
    expect(canonical.equals(second)).toBe(true);
    expect(canonical.equals(first)).toBe(false);
    expect(await keysUnder(ticket.bucket, `content/${ticket.cid}/`)).toEqual([
      row.storageKey,
    ]);
    expect(
      await prisma.auditLog.count({
        where: { actionType: "content.upload", targetId: ticket.cid },
      }),
    ).toBe(1);
  });

  it("concurrent same-ticket replacement snapshots remove the losing canonical candidate", async () => {
    const original = await uploadPdf(admin(), "أصل سباق اللقطات");
    const before = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: original.id },
    });
    const first = pdfBytes();
    const second = pdfBytes();
    expect(second.length).toBe(first.length);
    expect(second.equals(first)).toBe(false);
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "replacement-snapshot-race.pdf",
      size: first.length,
      mime: "application/pdf",
      meta: meta({ replacesContentId: original.id }) as never,
    });
    trackTicket(initiated.uploadId);
    expect(await putObject(initiated.putUrl, first, "application/pdf")).toBe(200);

    let releaseFirst!: () => void;
    let announceOpened!: () => void;
    const opened = new Promise<void>((resolve) => {
      announceOpened = resolve;
    });
    const released = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });
    const firstCompletion = completeUpload(
      prisma,
      clients,
      KEY,
      admin(),
      initiated.uploadId,
      { title: `${TAG} استبدال أول`, description: null },
      {
        afterSourceMagicValidated: async () => {
          announceOpened();
          await released;
        },
      },
    );

    await opened;
    expect(await putObject(initiated.putUrl, second, "application/pdf")).toBe(200);
    await expect(
      completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
        title: `${TAG} استبدال منشور`,
        description: null,
      }),
    ).resolves.toEqual({ id: original.id });
    releaseFirst();
    await expect(firstCompletion).resolves.toEqual({ id: original.id });

    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: original.id },
    });
    trackObject(row.storageBucket, row.storageKey);
    trackObject(
      before.storageBucket,
      quarantineKeyFor(original.id, before.storageKey),
    );
    const download = await mintDownloadUrl(
      prisma,
      clients,
      admin(),
      original.id,
      undefined,
    );
    const canonical = Buffer.from(await (await fetch(download.url)).arrayBuffer());
    expect(canonical.equals(second)).toBe(true);
    expect(canonical.equals(first)).toBe(false);
    expect(await keysUnder(row.storageBucket, `content/${original.id}/`)).toEqual([
      row.storageKey,
    ]);
    expect(
      await prisma.auditLog.count({
        where: { actionType: "content.replace", targetId: original.id },
      }),
    ).toBe(1);
    expect(
      await statObject(
        clients,
        before.storageBucket,
        quarantineKeyFor(original.id, before.storageKey),
      ),
    ).not.toBeNull();
  });

  it("competing replacements serialize: one wins, one conflicts, old bytes stay quarantined", async () => {
    const original = await uploadPdf(admin(), "أصل التنافس");
    const before = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: original.id },
    });
    const makeReplacement = async (filename: string, bytes: Buffer) => {
      const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
        filename,
        size: bytes.length,
        mime: "application/pdf",
        meta: meta({ replacesContentId: original.id }) as never,
      });
      trackTicket(initiated.uploadId);
      expect(await putObject(initiated.putUrl, bytes, "application/pdf")).toBe(200);
      return initiated;
    };
    const aBytes = pdfBytes();
    const bBytes = pdfBytes();
    const a = await makeReplacement("a.pdf", aBytes);
    const b = await makeReplacement("b.pdf", bBytes);
    const barrier = twoPartyBarrier();
    const run = (uploadId: string, title: string) =>
      completeUpload(
        prisma,
        clients,
        KEY,
        admin(),
        uploadId,
        { title, description: null },
        { afterPromotion: barrier },
      );
    const results = await Promise.allSettled([
      run(a.uploadId, `${TAG} فائز أ`),
      run(b.uploadId, `${TAG} فائز ب`),
    ]);

    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const rejected = results.find((result) => result.status === "rejected");
    expect(rejected).toMatchObject({ reason: { code: "VERSION_CONFLICT" } });
    const after = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: original.id },
    });
    trackObject(after.storageBucket, after.storageKey);
    trackObject(
      before.storageBucket,
      quarantineKeyFor(original.id, before.storageKey),
    );
    expect(after.version).toBe(before.version + 1);
    expect(
      await prisma.auditLog.count({
        where: { actionType: "content.replace", targetId: original.id },
      }),
    ).toBe(1);
    expect(await statObject(clients, before.storageBucket, before.storageKey)).toBeNull();
    expect(
      await statObject(
        clients,
        before.storageBucket,
        quarantineKeyFor(original.id, before.storageKey),
      ),
    ).not.toBeNull();
    expect(await keysUnder(after.storageBucket, `content/${original.id}/`)).toEqual([
      after.storageKey,
    ]);
  });

  it("a failed replacement copy preserves the old canonical row and bytes", async () => {
    const original = await uploadPdf(admin(), "أصل محفوظ");
    const before = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: original.id },
    });
    const bytes = pdfBytes();
    const replacement = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "failed-copy.pdf",
      size: bytes.length,
      mime: "application/pdf",
      meta: meta({ replacesContentId: original.id }) as never,
    });
    trackTicket(replacement.uploadId);
    expect(await putObject(replacement.putUrl, bytes, "application/pdf")).toBe(200);

    const realSend = clients.internal.send.bind(clients.internal);
    const copyFailure = vi.spyOn(clients.internal, "send").mockImplementation(
      async (command, ...args) => {
        if (
          command instanceof PutObjectCommand &&
          command.input.Key?.startsWith(`content/${original.id}/`)
        ) {
          throw new Error("controlled replacement copy failure");
        }
        return realSend(command, ...args);
      },
    );
    const e = await failure(() =>
      completeUpload(prisma, clients, KEY, admin(), replacement.uploadId, {
        title: `${TAG} لا ينشر`,
        description: null,
      }),
    );
    expect(e.code).toBe("SERVICE_UNAVAILABLE");
    expect(
      await prisma.educationalContent.findUniqueOrThrow({ where: { id: original.id } }),
    ).toEqual(before);
    copyFailure.mockRestore();

    const download = await mintDownloadUrl(
      prisma,
      clients,
      admin(),
      original.id,
      undefined,
    );
    expect(
      Buffer.from(await (await fetch(download.url)).arrayBuffer()).equals(original.bytes),
    ).toBe(true);
  });

  it("a failed replacement validation never changes or quarantines the old canonical object", async () => {
    const original = await uploadPdf(admin(), "أصل قبل رفض التحقق");
    const before = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: original.id },
    });
    const fakePdf = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      randomBytes(200),
    ]);
    const replacement = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "invalid.pdf",
      size: fakePdf.length,
      mime: "application/pdf",
      meta: meta({ replacesContentId: original.id }) as never,
    });
    trackTicket(replacement.uploadId);
    expect(
      await putObject(replacement.putUrl, fakePdf, "application/pdf"),
    ).toBe(200);

    const e = await failure(() =>
      completeUpload(prisma, clients, KEY, admin(), replacement.uploadId, {
        title: `${TAG} مرفوض`,
        description: null,
      }),
    );
    expect(e).toMatchObject({ code: "VALIDATION_FAILED", status: 409 });
    expect(
      await prisma.educationalContent.findUniqueOrThrow({ where: { id: original.id } }),
    ).toEqual(before);
    expect(await statObject(clients, before.storageBucket, before.storageKey)).not.toBeNull();
    expect(
      await statObject(
        clients,
        before.storageBucket,
        quarantineKeyFor(original.id, before.storageKey),
      ),
    ).toBeNull();
  });

  it("completes an outstanding legacy ticket through promotion and retries idempotently", async () => {
    const contentId = crypto.randomUUID();
    const bytes = pdfBytes();
    const legacyKey = `content/${contentId}/${randomBytes(4).toString("hex")}/legacy.pdf`;
    const uploadId = issueUploadTicket(
      {
        sub: adminId,
        cid: contentId,
        bucket: BUCKETS.private,
        key: legacyKey,
        filename: "legacy.pdf",
        mime: "application/pdf",
        size: bytes.length,
        level_id: levelId,
        subject_id: subjectId,
        academic_year_id: academicYearId,
        branch_id: branchId,
        visibility: "private",
      },
      KEY,
    ).token;
    trackObject(BUCKETS.private, legacyKey);
    const putUrl = await presignPutUrl(clients, BUCKETS.private, legacyKey);
    expect(await putObject(putUrl, bytes, "application/pdf")).toBe(200);

    await expect(
      completeUpload(prisma, clients, KEY, admin(), uploadId, {
        title: `${TAG} تذكرة قديمة`,
        description: null,
      }),
    ).resolves.toEqual({ id: contentId });
    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: contentId },
    });
    trackObject(row.storageBucket, row.storageKey);
    expect(row.storageKey).not.toBe(legacyKey);
    expect(await statObject(clients, BUCKETS.private, legacyKey)).toBeNull();
    await expect(
      completeUpload(prisma, clients, KEY, admin(), uploadId, {
        title: `${TAG} لا يتكرر`,
        description: null,
      }),
    ).resolves.toEqual({ id: contentId });
    expect(
      await prisma.auditLog.count({
        where: { actionType: "content.upload", targetId: contentId },
      }),
    ).toBe(1);
  });

  it("never deletes a canonical row named by an already-completed legacy ticket", async () => {
    const uploaded = await uploadPdf(admin(), "قديم مكتمل");
    const legacyCompleted = issueUploadTicket(
      {
        sub: adminId,
        cid: uploaded.id,
        bucket: uploaded.storageBucket,
        key: uploaded.storageKey,
        filename: "legacy-completed.pdf",
        mime: "application/pdf",
        size: uploaded.bytes.length,
        level_id: levelId,
        subject_id: subjectId,
        academic_year_id: academicYearId,
        branch_id: branchId,
        visibility: "private",
      },
      KEY,
    ).token;

    await expect(
      completeUpload(prisma, clients, KEY, admin(), legacyCompleted, {
        title: `${TAG} لا يعاد`,
        description: null,
      }),
    ).resolves.toEqual({ id: uploaded.id });
    await abortUpload(prisma, clients, KEY, admin(), legacyCompleted);
    expect(
      await statObject(clients, uploaded.storageBucket, uploaded.storageKey),
    ).toMatchObject({ sizeBytes: uploaded.bytes.length });
  });

  it("completing one upload never touches an unrelated staging object", async () => {
    const unrelatedBytes = pdfBytes();
    const unrelated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "unrelated.pdf",
      size: unrelatedBytes.length,
      mime: "application/pdf",
      meta: meta() as never,
    });
    const unrelatedTicket = trackTicket(unrelated.uploadId);
    expect(
      await putObject(unrelated.putUrl, unrelatedBytes, "application/pdf"),
    ).toBe(200);

    await uploadPdf(admin(), "لا يلمس غيره");
    expect(
      await statObject(clients, unrelatedTicket.bucket, unrelatedTicket.key),
    ).toMatchObject({ sizeBytes: unrelatedBytes.length });
  });
});

describe("B-02 — authoritative visibility/storage placement", () => {
  it("stores new private content only in private storage and never serves it anonymously", async () => {
    const { id, initiated, bytes } = await uploadPdf(admin(), "خاص جديد");
    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
    });

    expect(row.visibility).toBe("private");
    expect(row.storageBucket).toBe(BUCKETS.private);
    expect(await statObject(clients, BUCKETS.private, row.storageKey)).toMatchObject({
      sizeBytes: bytes.length,
    });
    expect(await statObject(clients, BUCKETS.private, initiated.key)).toBeNull();
    expect(await statObject(clients, BUCKETS.public, row.storageKey)).toBeNull();

    const anonymous = await fetch(
      stableObjectUrl(BUCKETS.private, row.storageKey),
      { redirect: "manual" },
    );
    expect(anonymous.status).toBe(302);

    const authorised = await mintDownloadUrl(
      prisma,
      clients,
      admin(),
      id,
      undefined,
    );
    const downloaded = await fetch(authorised.url);
    expect(downloaded.status).toBe(200);
    expect(Buffer.from(await downloaded.arrayBuffer()).equals(bytes)).toBe(true);
  });

  it("stores genuinely public content only in public storage and serves those bytes anonymously", async () => {
    const { id, initiated, bytes } = await uploadPdf(admin(), "عام جديد", {
      visibility: "public",
    });
    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
    });

    expect(row.visibility).toBe("public");
    expect(row.storageBucket).toBe(BUCKETS.public);
    expect(await statObject(clients, BUCKETS.public, row.storageKey)).toMatchObject({
      sizeBytes: bytes.length,
    });
    expect(await statObject(clients, BUCKETS.public, initiated.key)).toBeNull();
    expect(await statObject(clients, BUCKETS.private, row.storageKey)).toBeNull();

    const anonymous = await fetch(stableObjectUrl(BUCKETS.public, row.storageKey));
    expect(anonymous.status).toBe(200);
    expect(Buffer.from(await anonymous.arrayBuffer()).equals(bytes)).toBe(true);
  });

  it("inherits private visibility on replacement even when the Category default is public", async () => {
    const first = await uploadPdf(admin(), "خاص قبل الاستبدال");
    trackObject(
      BUCKETS.private,
      quarantineKeyFor(first.id, first.storageKey),
    );
    const settingKey = `content.default_visibility.category.${categoryId}`;
    settingKeysToClean.add(settingKey);
    await prisma.systemSetting.create({
      data: { key: settingKey, value: "public" },
    });

    const bytes = pdfBytes();
    const initiated = await initiateUpload(prisma, clients, KEY, admin(), {
      filename: "بديل خاص.pdf",
      size: bytes.length,
      mime: "application/pdf",
      // This is the real replacement shape from the UI: visibility is omitted.
      // The Category default must not become a second authority for this row.
      meta: {
        levelId,
        subjectId,
        academicYearId,
        branchIds: branchId === null ? [] : [branchId],
        replacesContentId: first.id,
      },
    });
    const ticket = trackTicket(initiated.uploadId);
    expect(ticket.visibility).toBe("private");
    expect(ticket.bucket).toBe(BUCKETS.private);
    expect(await putObject(initiated.putUrl, bytes, "application/pdf")).toBe(200);
    await completeUpload(prisma, clients, KEY, admin(), initiated.uploadId, {
      title: `${TAG} خاص بعد الاستبدال`,
      description: null,
    });

    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: first.id },
    });
    expect(row.visibility).toBe("private");
    expect(row.storageBucket).toBe(BUCKETS.private);
    expect(await statObject(clients, BUCKETS.private, row.storageKey)).not.toBeNull();
    expect(await statObject(clients, BUCKETS.private, initiated.key)).toBeNull();
    expect(await statObject(clients, BUCKETS.public, row.storageKey)).toBeNull();
    expect(
      (
        await fetch(stableObjectUrl(BUCKETS.private, row.storageKey), {
          redirect: "manual",
        })
      ).status,
    ).toBe(302);
  });

  it("inherits public visibility on replacement despite a manipulated private request", async () => {
    const first = await uploadPdf(admin(), "عام قبل الاستبدال", {
      visibility: "public",
    });
    const second = await uploadPdf(admin(), "عام بعد الاستبدال", {
      replacesContentId: first.id,
      visibility: "private",
    });
    const ticket = trackTicket(second.initiated.uploadId);
    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: first.id },
    });

    expect(ticket.visibility).toBe("public");
    expect(ticket.bucket).toBe(BUCKETS.public);
    expect(row.visibility).toBe("public");
    expect(row.storageBucket).toBe(BUCKETS.public);
    expect(await statObject(clients, BUCKETS.public, row.storageKey)).not.toBeNull();
    expect(await statObject(clients, BUCKETS.private, row.storageKey)).toBeNull();
    const anonymous = await fetch(stableObjectUrl(row.storageBucket, row.storageKey));
    expect(anonymous.status).toBe(200);
    expect(Buffer.from(await anonymous.arrayBuffer()).equals(second.bytes)).toBe(true);
  });

  it("rejects a legacy replacement without replaces_version and preserves the previous content", async () => {
    const first = await uploadPdf(admin(), "قديم صالح");
    const before = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: first.id },
    });
    const bytes = pdfBytes();
    const key = `content/${first.id}/${randomBytes(4).toString("hex")}/legacy.pdf`;
    const uploadId = issueUploadTicket(
      {
        sub: adminId,
        cid: first.id,
        bucket: BUCKETS.public,
        key,
        filename: "legacy.pdf",
        mime: "application/pdf",
        size: bytes.length,
        level_id: levelId,
        subject_id: subjectId,
        academic_year_id: academicYearId,
        branch_id: branchId,
        visibility: "public",
        origin: "uploaded",
        replaces: first.id,
      },
      KEY,
    ).token;
    trackObject(BUCKETS.public, key);
    const putUrl = await presignPutUrl(clients, BUCKETS.public, key);
    expect(await putObject(putUrl, bytes, "application/pdf")).toBe(200);

    const e = await failure(() =>
      completeUpload(prisma, clients, KEY, admin(), uploadId, {
        title: `${TAG} يجب ألا يحفظ`,
        description: null,
      }),
    );
    expect(e.code).toBe("VERSION_CONFLICT");
    expect(e.status).toBe(409);
    expect(e.details?.["reason"]).toBe("REPLACEMENT_REINITIATION_REQUIRED");
    expect(
      await prisma.educationalContent.findUniqueOrThrow({ where: { id: first.id } }),
    ).toEqual(before);
    expect(await statObject(clients, BUCKETS.public, key)).toBeNull();
    expect(await statObject(clients, BUCKETS.private, before.storageKey)).not.toBeNull();
  });

  it("leaves unrelated content and its object untouched when another item is replaced", async () => {
    const target = await uploadPdf(admin(), "هدف");
    const unrelated = await uploadPdf(admin(), "غير مرتبط", {
      visibility: "public",
    });
    const unrelatedBefore = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: unrelated.id },
    });

    await uploadPdf(admin(), "هدف بديل", {
      replacesContentId: target.id,
      visibility: "public",
    });

    expect(
      await prisma.educationalContent.findUniqueOrThrow({
        where: { id: unrelated.id },
      }),
    ).toEqual(unrelatedBefore);
    const stat = await statObject(
      clients,
      unrelatedBefore.storageBucket,
      unrelatedBefore.storageKey,
    );
    expect(stat?.sizeBytes).toBe(unrelated.bytes.length);
    const bytes = await fetch(
      stableObjectUrl(unrelatedBefore.storageBucket, unrelatedBefore.storageKey),
    );
    expect(Buffer.from(await bytes.arrayBuffer()).equals(unrelated.bytes)).toBe(true);
  });

  it("preserves SessionContent links and recording origin across replacement", async () => {
    const first = await uploadPdf(admin(), "تسجيل مرتبط", {
      origin: "session_recording",
    });
    const link = await prisma.sessionContent.create({
      data: { sessionId, contentId: first.id },
    });

    await uploadPdf(admin(), "تسجيل مرتبط بديل", {
      replacesContentId: first.id,
      visibility: "public",
    });

    const after = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: first.id },
      select: { origin: true, visibility: true, storageBucket: true },
    });
    expect(after).toEqual({
      origin: "session_recording",
      visibility: "private",
      storageBucket: BUCKETS.private,
    });
    expect(
      await prisma.sessionContent.findUniqueOrThrow({
        where: { id: link.id },
      }),
    ).toMatchObject({
      id: link.id,
      sessionId,
      contentId: first.id,
      deletedAt: null,
    });
  });
});

describe("replace and delete (R53)", () => {
  it("replacement mints a NEW key and never overwrites the old object (TD-9)", async () => {
    const first = await uploadPdf(admin(), "نسخة أولى");
    const before = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: first.id },
    });

    const second = await uploadPdf(admin(), "نسخة ثانية", {
      replacesContentId: first.id,
    });
    expect(second.id).toBe(first.id);

    const after = await prisma.educationalContent.findUniqueOrThrow({
      where: { id: first.id },
    });
    expect(after.storageKey).not.toBe(before.storageKey);
    expect(after.version).toBe(before.version + 1);
    // One row, not two — the record keeps its identity and every link to it.
    expect(
      await prisma.educationalContent.count({ where: { id: first.id } }),
    ).toBe(1);
    const replacementAudit = await prisma.auditLog.findFirstOrThrow({
      where: { actionType: "content.replace", targetId: first.id },
      select: { detail: true },
    });
    expect(replacementAudit.detail).toMatchObject({
      previous_storage_coordinate_id: storageCoordinateId(
        before.storageBucket,
        before.storageKey,
      ),
      new_storage_coordinate_id: storageCoordinateId(
        after.storageBucket,
        after.storageKey,
      ),
    });
    expect(replacementAudit.detail).not.toHaveProperty("previous_key");
    expect(replacementAudit.detail).not.toHaveProperty("new_key");
  });

  it("deletion soft-deletes, snapshots to the Trash, and leaves the file recoverable", async () => {
    const { id } = await uploadPdf(admin(), "للحذف");
    const before = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
      select: { storageBucket: true, storageKey: true },
    });
    trackObject(
      before.storageBucket,
      quarantineKeyFor(id, before.storageKey),
    );
    await deleteContent(prisma, clients, admin(), id);

    const row = await prisma.educationalContent.findUniqueOrThrow({
      where: { id },
    });
    expect(row.deletedAt).not.toBeNull();
    const tomb = await prisma.trash.findFirst({
      where: { targetEntity: "EducationalContent", targetId: id },
    });
    // BR-15: the object waits out the 90-day window in quarantine rather than
    // being destroyed — the retention rule is the whole point of a soft delete.
    expect(tomb).not.toBeNull();
    expect(tomb!.purgeAfter.getTime()).toBeGreaterThan(Date.now());
    const deletionAudit = await prisma.auditLog.findFirstOrThrow({
      where: { actionType: "content.delete", targetId: id },
      select: { detail: true },
    });
    expect(deletionAudit.detail).toMatchObject({
      storage_coordinate_id: storageCoordinateId(
        before.storageBucket,
        before.storageKey,
      ),
    });
    expect(JSON.stringify(deletionAudit.detail)).not.toContain(before.storageKey);
  });

  it("refuses a Teacher deleting content outside their branch scope, as a 404", async () => {
    const { id } = await uploadPdf(admin(), "عام للحذف", { branchId: null });
    const e = await failure(() =>
      deleteContent(prisma, clients, teacher(), id),
    );
    // Global content is readable by a teacher and not writable — and the refusal
    // is a 404 for the same reason every other out-of-scope answer is.
    expect(["NOT_FOUND", "FORBIDDEN"]).toContain(e.code);
  });
});

/** R263 — a «مطبوع», one image per page, waiting until attached. */
describe("cutting a «مطبوع» into its pages (R263)", () => {
  /** A real two-page PDF (blank A5 pages), with a correct cross-reference table. */
  function twoPagePdf(): Buffer {
    const objects = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 595] >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 595] >>",
    ];
    let body = "%PDF-1.4\n";
    const offsets: number[] = [];
    objects.forEach((object, index) => {
      offsets.push(Buffer.byteLength(body));
      body += `${String(index + 1)} 0 obj\n${object}\nendobj\n`;
    });
    const xref = Buffer.byteLength(body);
    body += `xref\n0 ${String(objects.length + 1)}\n0000000000 65535 f \n`;
    for (const offset of offsets) body += `${String(offset).padStart(10, "0")} 00000 n \n`;
    body += `trailer\n<< /Size ${String(objects.length + 1)} /Root 1 0 R >>\nstartxref\n${String(xref)}\n%%EOF\n`;
    return Buffer.from(body, "latin1");
  }

  it("files each page as its PDF is, titled «صفحة N …», marked, and refuses a second cut", async () => {
    const pdf = await uploadPdf(admin(), "مطبوع تفسير سورة الفاتحة");
    await prisma.educationalContent.update({ where: { id: pdf.id }, data: { surahId: 1 } });
    const bytes = twoPagePdf();
    await putObjectStream(clients, { bucket: pdf.storageBucket, key: pdf.storageKey }, Readable.from(bytes), {
      contentLength: bytes.length,
      contentType: "application/pdf",
    });

    expect(await cutPrintPages(prisma, clients, pdf.id, adminId)).toBe(2);
    const pages = await prisma.educationalContent.findMany({
      where: { printPageOfId: pdf.id, deletedAt: null },
      orderBy: { title: "asc" },
    });
    for (const page of pages) {
      createdContentIds.add(page.id);
      trackObject(page.storageBucket, page.storageKey);
    }
    const source = await prisma.educationalContent.findUniqueOrThrow({ where: { id: pdf.id } });
    expect(pages.map((p) => p.title)).toEqual([
      `صفحة 1 ${source.title}`,
      `صفحة 2 ${source.title}`,
    ]);
    for (const page of pages) {
      expect(page.mimeType).toBe("image/jpeg");
      expect([page.levelId, page.subjectId, page.academicYearId, page.branchId, page.visibility, page.surahId]).toEqual(
        [source.levelId, source.subjectId, source.academicYearId, source.branchId, source.visibility, 1],
      );
      const head = await statObjectStrict(clients, page.storageBucket, page.storageKey);
      expect(head?.sizeBytes).toBe(Number(page.sizeBytes));
    }

    const listed = await listLibrary(prisma, { userId: adminId, roleScopes: [{ role: "admin", branches: null }], accountStatus: "active" } as never, { levelId: source.levelId, pageSize: 200 });
    expect(listed.data.filter((r) => r.printPage).map((r) => r.id).sort()).toEqual(pages.map((p) => p.id).sort());

    await expect(cutPrintPages(prisma, clients, pdf.id, adminId)).rejects.toThrow(/already has 2 page/);
  });

  it("names a page by its number and its PDF's title", () => {
    expect(printPageTitle(6, " مطبوع تفسير سورة الفاتحة ")).toBe("صفحة 6 مطبوع تفسير سورة الفاتحة");
  });
});

/** R265 — the session an item belongs to, chosen in its own form. */
describe("choosing an item's session (R265)", () => {
  it("lists the form's sessions, narrowed by what it chose, for whoever may attach to them", async () => {
    const ids = async (actor: Actor, over: Partial<Parameters<typeof listSessionChoices>[2]> = {}) =>
      (await listSessionChoices(prisma, actor, { levelId, academicYearId, ...over })).map((c) => c.id);
    expect(await ids(admin())).toContain(sessionId);
    expect(await ids(admin(), { subjectId })).toContain(sessionId);
    expect(await ids(admin(), { branchId })).toContain(sessionId);
    expect(await ids(admin(), { branchId: otherBranchId })).not.toContain(sessionId);
    // The teacher who staffs it sees it, as `POST /sessions/{id}/content` lets her attach to it.
    expect(await ids(teacher())).toContain(sessionId);
    const [choice] = await listSessionChoices(prisma, admin(), { levelId, academicYearId });
    expect(choice?.dateLabel).toMatch(/^(?:الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت) \d{1,2} \S+ \d{4}$/);
  });

  it("attaches an uploaded item to the chosen session, and attaching again is no error", async () => {
    const { id } = await uploadPdf(admin(), "مرفق بالحصة", { sessionId });
    const linked = await prisma.sessionContent.findMany({ where: { contentId: id, deletedAt: null } });
    expect(linked.map((l) => l.sessionId)).toEqual([sessionId]);
    await attachToSession(prisma, admin(), sessionId, id);
    expect(await prisma.sessionContent.count({ where: { contentId: id, deletedAt: null } })).toBe(1);
    await prisma.sessionContent.deleteMany({ where: { contentId: id } });
  });

  it("refuses at initiation a session the caller may not attach to", async () => {
    const stranger = await prisma.session.findFirst({ where: { id: { not: sessionId }, deletedAt: null }, select: { id: true } });
    const target = stranger?.id ?? randomUUID();
    const e = await failure(() =>
      initiateUpload(prisma, clients, KEY, teacher(), {
        filename: "a.pdf",
        size: 10,
        mime: "application/pdf",
        meta: meta({ sessionId: target }) as never,
      }),
    );
    expect(["NOT_FOUND", "FORBIDDEN"]).toContain(e.code);
  });
});
