/**
 * **SRS Revision 278 — «الإحصائيات»: how the platform is used** (the Owner,
 * 2026-12-17). Three things:
 *
 *   1. `recordUsage` — what a page reports about its own visit: pages opened,
 *      time on them and how far they were read, every component clicked and
 *      every component SHOWN (so «never clicked» can be told apart from «never
 *      seen»), searches, recordings played, files opened or downloaded.
 *   2. `readStatistics` — the Super Admin's totals for a period.
 *   3. `applyUsageRetention` — two years of detail, then monthly totals.
 *
 * **Totals only** (the Owner's choice): no user id is stored with a visit or an
 * event; a signed-in visit carries its capacity (role) and where it belongs
 * (branch, Category, Level ids) so totals can be cut by them, and nothing more.
 * The visitor's IP is turned into a country and a city and is never stored.
 */
import type { AnalyticsEventKind, PrismaClient } from '../generated/prisma/client.js';
import type { Place } from '../lib/geoip.js';
import { AppError } from '../lib/errors.js';
import { moroccoParts, moroccoWallClockToInstant } from '../lib/morocco-clock.js';
import { deviceOf, pathTemplate, sourceOf } from '../lib/visit-context.js';
import type { Actor } from '../policies/actor.js';
import { branchesForRole } from '../policies/branch-scope.js';
import { assertFreshActive } from '../policies/freshness.policy.js';
import * as audit from '../repositories/audit.repository.js';
import * as repo from '../repositories/analytics.repository.js';

/* ── recording ────────────────────────────────────────────────────────────── */

export interface UsageEventInput {
  kind: AnalyticsEventKind;
  path: string;
  query?: string | undefined;
  target?: string | undefined;
  durationMs?: number | undefined;
  scrollPct?: number | undefined;
  /** How long ago it happened, client-measured (a batch waits up to ~10 s). */
  agoMs?: number | undefined;
}

export interface UsageInput {
  visitId: string;
  landing?: { path: string; referrer?: string | null | undefined; src?: string | null | undefined } | undefined;
  events: UsageEventInput[];
  shown: { path: string; targets: string[] }[];
}

export interface UsageContext {
  actor: Actor | null;
  userAgent: string | undefined;
  ownHost: string;
  place: () => Place | null;
  now?: Date;
}

/** The query values worth a total: what a library or calendar page is showing. */
const QUERY_KEYS = new Set(['surah_id', 'subject_id', 'view', 'tab', 'kind', 'level_id', 'category_id', 'src']);

export function cleanQuery(query: string | undefined): string | null {
  if (!query) return null;
  const params = new URLSearchParams(query.startsWith('?') ? query.slice(1) : query);
  const kept: string[] = [];
  for (const [key, value] of params) {
    if (!QUERY_KEYS.has(key) || value === '') continue;
    const safe = /^[0-9a-f-]{36}$/i.test(value) ? ':id' : value.replace(/[^\p{L}\p{N}_-]/gu, '').slice(0, 30);
    kept.push(`${key}=${safe}`);
  }
  return kept.length > 0 ? kept.sort().join('&').slice(0, 200) : null;
}

/** A component's name or a search term: one line, short, no digits runs. */
export function cleanTarget(target: string | undefined, kind: AnalyticsEventKind): string | null {
  if (target === undefined) return null;
  const line = target.replace(/\s+/g, ' ').trim();
  if (line === '') return null;
  if (kind === 'play' || kind === 'open' || kind === 'download') {
    return /^[0-9a-f-]{36}$/i.test(line) ? line.toLowerCase() : null;
  }
  // A long run of digits is a phone number or an id, never a component's name.
  return line.replace(/\d{5,}/g, '#').slice(0, 160);
}

const ROLE_ORDER = ['super_admin', 'admin', 'teacher', 'parent', 'student'];

export function capacityOf(actor: Actor | null): string {
  if (actor === null || actor.accountStatus !== undefined && actor.accountStatus !== 'active') return 'anonymous';
  if (actor.activeRole) return actor.activeRole;
  return ROLE_ORDER.find((r) => actor.roles.includes(r)) ?? 'anonymous';
}

/** Where a signed-in person belongs, kept a few minutes per person. */
const placementCache = new Map<string, { at: number; levelIds: string[]; categoryIds: string[] }>();

async function placementOf(prisma: PrismaClient, userId: string, now: number) {
  const cached = placementCache.get(userId);
  if (cached && now - cached.at < 5 * 60_000) return cached;
  const fresh = { at: now, ...(await repo.enrolmentPlacement(prisma, userId)) };
  if (placementCache.size > 5000) placementCache.clear();
  placementCache.set(userId, fresh);
  return fresh;
}

/**
 * R278 — who has kept their own visits out (the Owner: «i don't want my usage
 * to be included in the report»), cached a minute per person and cleared at
 * once when the person changes it.
 */
const exclusionCache = new Map<string, { at: number; excluded: boolean }>();

async function excludedPerson(prisma: PrismaClient, userId: string, now: number): Promise<boolean> {
  const cached = exclusionCache.get(userId);
  if (cached && now - cached.at < 60_000) return cached.excluded;
  const excluded = await repo.isExcluded(prisma, userId);
  if (exclusionCache.size > 5000) exclusionCache.clear();
  exclusionCache.set(userId, { at: now, excluded });
  return excluded;
}

/** `PUT /admin/statistics/exclusion` — the caller's own visits in or out of the counts. */
export async function setStatisticsExclusion(prisma: PrismaClient, caller: Actor, excluded: boolean): Promise<{ excluded: boolean }> {
  const actor = await assertFreshActive(prisma, caller.userId, ['super_admin'], caller.activeRole);
  await prisma.$transaction(async (tx) => {
    await repo.setExcluded(tx, actor.userId, excluded);
    await audit.write(tx, {
      actorUserId: actor.userId,
      activeRole: actor.activeRole,
      actionType: 'statistics.exclusion_set',
      targetEntity: 'User',
      targetId: actor.userId,
      detail: { excluded },
    });
  });
  exclusionCache.delete(actor.userId);
  return { excluded };
}

function dayOf(parts: { year: number; month: number; day: number }): Date {
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
}

export async function recordUsage(prisma: PrismaClient, ctx: UsageContext, input: UsageInput): Promise<void> {
  const now = ctx.now ?? new Date();
  const today = dayOf(moroccoParts(now));
  const role = capacityOf(ctx.actor);
  // A person who has kept their visits out: nothing of this batch is counted.
  if (ctx.actor !== null && role !== 'anonymous' && (await excludedPerson(prisma, ctx.actor.userId, now.getTime()))) return;

  let visit = await repo.findVisit(prisma, input.visitId);
  if (visit === null) {
    const device = deviceOf(ctx.userAgent);
    const landingPath = pathTemplate(input.landing?.path ?? input.events[0]?.path ?? '/');
    const source = sourceOf(input.landing?.referrer ?? null, input.landing?.src ?? null, ctx.ownHost);
    const place = ctx.place();
    await repo.createVisit(prisma, {
      id: input.visitId,
      startedAt: now,
      lastSeenAt: now,
      day: today,
      countryCode: place?.countryCode ?? null,
      country: place?.country?.slice(0, 80) ?? null,
      city: place?.city?.slice(0, 120) ?? null,
      deviceType: device.deviceType,
      os: device.os,
      browser: device.browser,
      sourceKind: source.kind,
      sourceHost: source.host,
      landingPath,
      role: 'anonymous',
      branchIds: [],
      categoryIds: [],
      levelIds: [],
    });
    visit = { id: input.visitId, role: 'anonymous' };
  }

  let attribution: { role: string; branchIds: string[]; categoryIds: string[]; levelIds: string[] } | undefined;
  if (ctx.actor !== null && role !== 'anonymous' && role !== visit.role) {
    const branches = branchesForRole(ctx.actor.roleScopes, role) ?? [];
    const placement = await placementOf(prisma, ctx.actor.userId, now.getTime());
    attribution = { role, branchIds: branches, categoryIds: placement.categoryIds, levelIds: placement.levelIds };
  }

  const rows = input.events.map((e) => {
    const at = new Date(now.getTime() - Math.min(Math.max(e.agoMs ?? 0, 0), 120_000));
    const parts = moroccoParts(at);
    const weekday = new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay();
    return {
      visitId: input.visitId,
      at,
      day: dayOf(parts),
      hour: parts.hour,
      weekday,
      kind: e.kind,
      path: pathTemplate(e.path),
      query: cleanQuery(e.query),
      target: cleanTarget(e.target, e.kind),
      role,
      durationMs: e.kind === 'page_leave' && e.durationMs !== undefined ? Math.min(Math.round(e.durationMs), 6 * 3600_000) : null,
      scrollPct: e.kind === 'page_leave' && e.scrollPct !== undefined ? Math.min(Math.max(Math.round(e.scrollPct), 0), 100) : null,
    };
  });
  await repo.insertEvents(prisma, rows);

  const shown = new Map<string, { path: string; target: string }>();
  for (const page of input.shown) {
    const path = pathTemplate(page.path);
    for (const raw of page.targets) {
      const target = cleanTarget(raw, 'click');
      if (target !== null) shown.set(`${path}\u0000${target}`, { path, target });
    }
  }
  await repo.countShown(prisma, today, [...shown.values()]);

  await repo.touchVisit(prisma, input.visitId, {
    lastSeenAt: now,
    pageViews: rows.filter((r) => r.kind === 'page_view').length,
    ...(attribution ? { attribution } : {}),
  });
}

/* ── «الإحصائيات» ─────────────────────────────────────────────────────────── */

export type Audience = 'all' | 'anonymous' | 'signed_in' | 'super_admin' | 'admin' | 'teacher' | 'parent' | 'student';

export interface StatisticsQuery {
  from: string;
  to: string;
  audience: Audience;
}

const isoDay = (d: Date): string => d.toISOString().slice(0, 10);
const parseDay = (s: string): Date => new Date(`${s}T00:00:00Z`);
const round = (n: number, digits = 1): number => Math.round(n * 10 ** digits) / 10 ** digits;

function startOfMoroccoDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return moroccoWallClockToInstant(y, m, d);
}

function nextDay(day: string): string {
  return isoDay(new Date(parseDay(day).getTime() + 86_400_000));
}

export async function readStatistics(prisma: PrismaClient, caller: Actor, q: StatisticsQuery, now: Date = new Date()) {
  await assertFreshActive(prisma, caller.userId, ['super_admin'], caller.activeRole);
  if (q.from > q.to) {
    throw new AppError('VALIDATION_FAILED', 'the period ends before it starts', { reason: 'PERIOD_REVERSED' });
  }
  const from = parseDay(q.from);
  const to = parseDay(q.to);
  const role = q.audience === 'all' ? null : q.audience;
  const vWhere = repo.visitWhere(from, to, role);
  const eWhere = (kind: AnalyticsEventKind | AnalyticsEventKind[]) => repo.eventWhere(from, to, role, kind);
  const auditFrom = startOfMoroccoDay(q.from);
  const auditTo = startOfMoroccoDay(nextDay(q.to));

  const [
    totals,
    daily,
    dailySignedIn,
    countries,
    cities,
    devices,
    systems,
    browsers,
    sources,
    hosts,
    landings,
    roles,
    hours,
    pageViews,
    pageLeaves,
    pageVisits,
    clicks,
    clickVisits,
    shown,
    searches,
    media,
    placed,
    actions,
    signIns,
    holders,
    monthly,
  ] = await Promise.all([
    repo.visitTotals(prisma, vWhere),
    repo.visitsBy(prisma, vWhere, 'day'),
    repo.visitsBy(prisma, { AND: [vWhere, { role: { not: 'anonymous' } }] }, 'day'),
    repo.visitsBy(prisma, vWhere, 'countryCode'),
    repo.visitsByCity(prisma, vWhere),
    repo.visitsBy(prisma, vWhere, 'deviceType'),
    repo.visitsBy(prisma, vWhere, 'os'),
    repo.visitsBy(prisma, vWhere, 'browser'),
    repo.visitsBy(prisma, vWhere, 'sourceKind'),
    repo.visitsBy(prisma, vWhere, 'sourceHost'),
    repo.visitsBy(prisma, vWhere, 'landingPath'),
    repo.visitsBy(prisma, repo.visitWhere(from, to, null), 'role'),
    repo.eventsByHour(prisma, eWhere('page_view')),
    repo.eventsByPath(prisma, eWhere('page_view')),
    repo.eventsByPath(prisma, eWhere('page_leave')),
    repo.eventsByPathVisit(prisma, eWhere('page_view')),
    repo.eventsByTarget(prisma, eWhere('click')),
    repo.eventsByTargetVisit(prisma, eWhere('click')),
    repo.shownTotals(prisma, from, to),
    repo.eventsByTarget(prisma, eWhere('search')),
    repo.eventsByKindTarget(prisma, eWhere(['play', 'open', 'download'])),
    repo.placements(prisma, vWhere),
    repo.actionsByType(prisma, auditFrom, auditTo),
    repo.signIns(prisma, startOfMoroccoDay(isoDay(new Date(now.getTime() - 365 * 86_400_000))), now),
    repo.roleHolders(prisma),
    repo.monthlyTotals(prisma, from, to),
  ]);

  const visitsOf = (row: { _count: { _all: number } }) => row._count._all;
  const byVisits = <T extends { visits: number }>(rows: T[]) => rows.sort((a, b) => b.visits - a.visits);

  /* pages: views, distinct visits, time visible, how far read */
  const visitsPerPath = new Map<string, number>();
  for (const r of pageVisits) visitsPerPath.set(r.path, (visitsPerPath.get(r.path) ?? 0) + 1);
  // A page reports its visible time in stretches (each time the tab is hidden),
  // so time per view is the stretches' SUM over the views, not their average.
  const leaveByPath = new Map(pageLeaves.map((r) => [r.path, r]));
  const pages = pageViews
    .map((r) => {
      const leave = leaveByPath.get(r.path);
      return {
        path: r.path,
        views: r._count._all,
        visits: visitsPerPath.get(r.path) ?? 0,
        avg_seconds: leave?._sum.durationMs != null ? round(leave._sum.durationMs / r._count._all / 1000) : null,
        avg_scroll: leave?._avg.scrollPct != null ? Math.round(leave._avg.scrollPct) : null,
      };
    })
    .sort((a, b) => b.views - a.views);

  /* components: shown on how many visits, clicked on how many */
  const key = (path: string, target: string | null) => `${path}\u0000${target ?? ''}`;
  const components = new Map<string, { path: string; target: string; shown: number; clicks: number; clicked_visits: number }>();
  const component = (path: string, target: string) => {
    const k = key(path, target);
    let row = components.get(k);
    if (!row) {
      row = { path, target, shown: 0, clicks: 0, clicked_visits: 0 };
      components.set(k, row);
    }
    return row;
  };
  for (const s of shown) component(s.path, s.target).shown += s._sum.visits ?? 0;
  for (const c of clicks) if (c.target) component(c.path, c.target).clicks += c._count._all;
  for (const c of clickVisits) if (c.target) component(c.path, c.target).clicked_visits += 1;

  /* where signed-in visitors belong */
  const tally = (pick: (p: (typeof placed)[number]) => string[]) => {
    const counts = new Map<string, number>();
    for (const p of placed) for (const id of new Set(pick(p))) counts.set(id, (counts.get(id) ?? 0) + 1);
    return counts;
  };
  const branchCounts = tally((p) => p.branchIds);
  const categoryCounts = tally((p) => p.categoryIds);
  const levelCounts = tally((p) => p.levelIds);

  const mediaIds = [...new Set(media.map((m) => m.target).filter((t): t is string => t !== null))];
  const [titles, branchRows, categoryRows, levelRows, countryRows] = await Promise.all([
    repo.contentTitles(prisma, mediaIds),
    repo.branchNames(prisma, [...branchCounts.keys()]),
    repo.categoryNames(prisma, [...categoryCounts.keys()]),
    repo.levelNames(prisma, [...levelCounts.keys()]),
    repo.countryNames(prisma, countries.map((c) => c.countryCode).filter((c): c is string => typeof c === 'string')),
  ]);
  const titleOf = new Map(titles.map((t) => [t.id, t.title]));
  const contentRows = new Map<string, { content_id: string; title: string | null; plays: number; opens: number; downloads: number }>();
  for (const m of media) {
    if (!m.target) continue;
    const row = contentRows.get(m.target) ?? { content_id: m.target, title: titleOf.get(m.target) ?? null, plays: 0, opens: 0, downloads: 0 };
    if (m.kind === 'play') row.plays += m._count._all;
    else if (m.kind === 'open') row.opens += m._count._all;
    else row.downloads += m._count._all;
    contentRows.set(m.target, row);
  }

  /* what people did (the audit log's writes), by action */
  const actionTotals = new Map<string, { action: string; count: number; people: number }>();
  for (const a of actions) {
    const row = actionTotals.get(a.actionType) ?? { action: a.actionType, count: 0, people: 0 };
    row.count += a._count._all;
    row.people += 1;
    actionTotals.set(a.actionType, row);
  }

  /* accounts: who holds each role, and how many of them signed in lately */
  const lastSignIn = new Map<string, number>();
  for (const s of signIns) {
    if (s.actorUserId === null) continue;
    lastSignIn.set(s.actorUserId, Math.max(lastSignIn.get(s.actorUserId) ?? 0, s.createdAt.getTime()));
  }
  const holdersByRole = new Map<string, Set<string>>();
  for (const h of holders) {
    const set = holdersByRole.get(h.role.name) ?? new Set<string>();
    set.add(h.userId);
    holdersByRole.set(h.role.name, set);
  }
  const since = (days: number) => now.getTime() - days * 86_400_000;
  const accounts = ROLE_ORDER.filter((r) => holdersByRole.has(r)).map((roleName) => {
    const users = [...(holdersByRole.get(roleName) ?? [])];
    const seen = (cut: number) => users.filter((u) => (lastSignIn.get(u) ?? 0) >= cut).length;
    return {
      role: roleName,
      accounts: users.length,
      signed_in_7d: seen(since(7)),
      signed_in_30d: seen(since(30)),
      signed_in_period: users.filter((u) => {
        const t = lastSignIn.get(u);
        return t !== undefined && t >= auditFrom.getTime() && t < auditTo.getTime();
      }).length,
      not_in_12_months: users.filter((u) => !lastSignIn.has(u)).length,
    };
  });
  const signInsPerDay = new Map<string, number>();
  for (const s of signIns) {
    if (s.createdAt < auditFrom || s.createdAt >= auditTo) continue;
    const p = moroccoParts(s.createdAt);
    const day = isoDay(dayOf(p));
    signInsPerDay.set(day, (signInsPerDay.get(day) ?? 0) + 1);
  }

  const signedInDaily = new Map(dailySignedIn.map((d) => [isoDay(d.day as Date), visitsOf(d)]));
  const countryName = new Map(countryRows.map((c) => [c.countryCode, c.country]));

  return {
    range: { from: q.from, to: q.to, audience: q.audience },
    viewer_excluded: await repo.isExcluded(prisma, caller.userId),
    overview: {
      visits: totals.visits,
      page_views: totals.pageViews,
      pages_per_visit: totals.visits > 0 ? round(totals.pageViews / totals.visits) : 0,
      bounce_rate: totals.visits > 0 ? round((100 * totals.bounced) / totals.visits) : 0,
      signed_in_visits: totals.signedIn,
      avg_page_seconds: (() => {
        const views = pageViews.reduce((n, r) => n + r._count._all, 0);
        const total = pageLeaves.reduce((n, r) => n + (r._sum.durationMs ?? 0), 0);
        return views > 0 && pageLeaves.length > 0 ? round(total / views / 1000) : null;
      })(),
    },
    daily: daily
      .map((d) => ({
        day: isoDay(d.day as Date),
        visits: visitsOf(d),
        page_views: d._sum.pageViews ?? 0,
        signed_in_visits: signedInDaily.get(isoDay(d.day as Date)) ?? 0,
        sign_ins: 0,
      }))
      .map((d) => ({ ...d, sign_ins: signInsPerDay.get(d.day) ?? 0 }))
      .sort((a, b) => a.day.localeCompare(b.day)),
    hours: hours.map((h) => ({ weekday: h.weekday, hour: h.hour, page_views: h._count._all })),
    pages,
    components: [...components.values()].sort((a, b) => a.path.localeCompare(b.path) || b.shown - a.shown || a.target.localeCompare(b.target)),
    searches: searches
      .filter((s) => s.target !== null)
      .map((s) => ({ term: s.target!, path: s.path, count: s._count._all }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 200),
    content: [...contentRows.values()].sort((a, b) => b.plays + b.opens + b.downloads - (a.plays + a.opens + a.downloads)).slice(0, 200),
    countries: byVisits(countries.map((c) => ({ code: (c.countryCode as string | null) ?? null, name: countryName.get(c.countryCode as string) ?? null, visits: visitsOf(c) }))),
    cities: byVisits(cities.map((c) => ({ country_code: c.countryCode, city: c.city!, visits: c._count._all }))).slice(0, 100),
    devices: byVisits(devices.map((d) => ({ name: d.deviceType as string, visits: visitsOf(d) }))),
    systems: byVisits(systems.map((d) => ({ name: d.os as string, visits: visitsOf(d) }))),
    browsers: byVisits(browsers.map((d) => ({ name: d.browser as string, visits: visitsOf(d) }))),
    sources: byVisits(sources.map((d) => ({ name: d.sourceKind as string, visits: visitsOf(d) }))),
    source_hosts: byVisits(hosts.filter((h) => h.sourceHost !== null).map((d) => ({ name: d.sourceHost as string, visits: visitsOf(d) }))).slice(0, 50),
    landing_pages: byVisits(landings.map((d) => ({ name: d.landingPath as string, visits: visitsOf(d) }))).slice(0, 50),
    roles: byVisits(roles.map((d) => ({ name: d.role as string, visits: visitsOf(d), page_views: d._sum.pageViews ?? 0 }))),
    branches: byVisits(branchRows.map((b) => ({ id: b.id, name: b.name, visits: branchCounts.get(b.id) ?? 0 }))),
    categories: byVisits(categoryRows.map((c) => ({ id: c.id, name: c.name, visits: categoryCounts.get(c.id) ?? 0 }))),
    levels: byVisits(levelRows.map((l) => ({ id: l.id, name: l.name, category_name: l.category.name, visits: levelCounts.get(l.id) ?? 0 }))),
    actions: [...actionTotals.values()].sort((a, b) => b.count - a.count),
    accounts,
    monthly: monthly.map((m) => ({ month: isoDay(m.month).slice(0, 7), dimension: m.dimension, key: m.key, count: m.count })),
  };
}

export type Statistics = Awaited<ReturnType<typeof readStatistics>>;

/* ── retention: two years of detail, then monthly totals ──────────────────── */

export const DETAIL_RETENTION_MONTHS = 24;

/**
 * The first day of the oldest month still kept in detail: the same day of the
 * month, 24 months ago, rounded down to its month (the Owner, 2026-12-17:
 * «2 years», then only monthly totals).
 */
export function detailHorizon(now: Date): Date {
  const p = moroccoParts(now);
  const months = p.year * 12 + (p.month - 1) - DETAIL_RETENTION_MONTHS;
  return new Date(Date.UTC(Math.floor(months / 12), months % 12, 1));
}

/**
 * Rolls every month older than the horizon into `AnalyticsMonthly`, then
 * deletes its detail. Idempotent: a month already rolled is skipped by the
 * primary key, and its detail is gone.
 */
export async function applyUsageRetention(prisma: PrismaClient, now: Date = new Date()): Promise<{ months: number; visits: number }> {
  const horizon = detailHorizon(now);
  const oldest = await repo.oldestDetailDay(prisma);
  if (oldest === null || oldest.day >= horizon) return { months: 0, visits: 0 };

  let months = 0;
  for (
    let month = new Date(Date.UTC(oldest.day.getUTCFullYear(), oldest.day.getUTCMonth(), 1));
    month < horizon;
    month = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1))
  ) {
    const last = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0));
    const vWhere = repo.visitWhere(month, last, null);
    const eWhere = (kind: AnalyticsEventKind | AnalyticsEventKind[]) => repo.eventWhere(month, last, null, kind);
    const [totals, countries, cities, devices, systems, browsers, sources, roles, pages, leaves, clicks, shown, searches, media] = await Promise.all([
      repo.visitTotals(prisma, vWhere),
      repo.visitsBy(prisma, vWhere, 'countryCode'),
      repo.visitsByCity(prisma, vWhere),
      repo.visitsBy(prisma, vWhere, 'deviceType'),
      repo.visitsBy(prisma, vWhere, 'os'),
      repo.visitsBy(prisma, vWhere, 'browser'),
      repo.visitsBy(prisma, vWhere, 'sourceKind'),
      repo.visitsBy(prisma, vWhere, 'role'),
      repo.eventsByPath(prisma, eWhere('page_view')),
      repo.eventsByPath(prisma, eWhere('page_leave')),
      repo.eventsByTarget(prisma, eWhere('click')),
      repo.shownTotals(prisma, month, last),
      repo.eventsByTarget(prisma, eWhere('search')),
      repo.eventsByKindTarget(prisma, eWhere(['play', 'open', 'download'])),
    ]);
    const leaveMs = new Map(leaves.map((l) => [l.path, l._sum.durationMs ?? 0]));
    const row = (dimension: string, key: string | null, count: number, durationMs = 0) => ({
      month,
      dimension,
      key: (key ?? '—').slice(0, 200),
      count,
      durationMs: BigInt(durationMs),
    });
    await repo.writeMonthly(prisma, [
      row('visits', 'all', totals.visits),
      row('visits', 'page_views', totals.pageViews),
      row('visits', 'signed_in', totals.signedIn),
      row('visits', 'bounced', totals.bounced),
      ...countries.map((c) => row('country', c.countryCode as string | null, c._count._all)),
      ...cities.map((c) => row('city', `${c.countryCode ?? ''} ${c.city ?? ''}`.trim(), c._count._all)),
      ...devices.map((c) => row('device', c.deviceType as string, c._count._all)),
      ...systems.map((c) => row('os', c.os as string, c._count._all)),
      ...browsers.map((c) => row('browser', c.browser as string, c._count._all)),
      ...sources.map((c) => row('source', c.sourceKind as string, c._count._all)),
      ...roles.map((c) => row('role', c.role as string, c._count._all)),
      ...pages.map((p) => row('page', p.path, p._count._all, leaveMs.get(p.path) ?? 0)),
      ...clicks.map((c) => row('click', `${c.path} ${c.target ?? ''}`, c._count._all)),
      ...shown.map((s) => row('shown', `${s.path} ${s.target}`, s._sum.visits ?? 0)),
      ...searches.map((s) => row('search', s.target, s._count._all)),
      ...media.map((m) => row(m.kind, m.target, m._count._all)),
    ]);
    months += 1;
  }
  const deleted = await repo.deleteDetailBefore(prisma, horizon);
  return { months, visits: deleted.visits };
}
