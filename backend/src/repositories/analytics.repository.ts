/**
 * R278 — «الإحصائيات»: every read and write of the usage tables, and the few
 * reads of the platform's own records the statistics put beside them.
 * Totals only: nothing here selects a user id into a result the screen sees.
 */
import type { AnalyticsEventKind, Prisma, PrismaClient } from '../generated/prisma/client.js';

type Db = PrismaClient | Prisma.TransactionClient;

export interface VisitRow {
  id: string;
  role: string;
}

export function findVisit(db: Db, id: string): Promise<VisitRow | null> {
  return db.analyticsVisit.findUnique({ where: { id }, select: { id: true, role: true } });
}

export async function createVisit(db: Db, data: Prisma.AnalyticsVisitUncheckedCreateInput): Promise<void> {
  // Two batches of one new visit can race; the second insert is a no-op.
  await db.analyticsVisit.createMany({ data: [data], skipDuplicates: true });
}

export async function touchVisit(
  db: Db,
  id: string,
  data: { lastSeenAt: Date; pageViews: number; attribution?: { role: string; branchIds: string[]; categoryIds: string[]; levelIds: string[] } },
): Promise<void> {
  await db.analyticsVisit.update({
    where: { id },
    data: {
      lastSeenAt: data.lastSeenAt,
      ...(data.pageViews > 0 ? { pageViews: { increment: data.pageViews } } : {}),
      ...(data.attribution ?? {}),
    },
  });
}

export async function insertEvents(db: Db, rows: Prisma.AnalyticsEventCreateManyInput[]): Promise<void> {
  if (rows.length > 0) await db.analyticsEvent.createMany({ data: rows });
}

export async function countShown(db: Db, day: Date, shown: { path: string; target: string }[]): Promise<void> {
  if (shown.length === 0) return;
  await db.$transaction(
    shown.map((s) =>
      db.analyticsImpressionDaily.upsert({
        where: { day_path_target: { day, path: s.path, target: s.target } },
        create: { day, path: s.path, target: s.target, visits: 1 },
        update: { visits: { increment: 1 } },
      }),
    ) as Prisma.PrismaPromise<unknown>[],
  );
}

/** Where a signed-in person belongs, as ids only: their Levels and Categories. */
export async function enrolmentPlacement(
  db: Db,
  userId: string,
): Promise<{ levelIds: string[]; categoryIds: string[] }> {
  const rows = await db.enrollment.findMany({
    where: { studentId: userId, deletedAt: null },
    select: { levelId: true, level: { select: { categoryId: true } } },
  });
  return {
    levelIds: [...new Set(rows.map((r) => r.levelId))],
    categoryIds: [...new Set(rows.map((r) => r.level.categoryId))],
  };
}

/** R278 — has this person kept their own visits out of the counts? */
export async function isExcluded(db: Db, userId: string): Promise<boolean> {
  const row = await db.user.findFirst({ where: { id: userId, deletedAt: null }, select: { excludedFromStatistics: true } });
  return row?.excludedFromStatistics === true;
}

export async function setExcluded(db: Db, userId: string, excluded: boolean): Promise<void> {
  await db.user.update({ where: { id: userId }, data: { excludedFromStatistics: excluded } });
}

/* ── reads for «الإحصائيات» ─────────────────────────────────────────────── */

export function visitWhere(from: Date, to: Date, role: string | null): Prisma.AnalyticsVisitWhereInput {
  return {
    day: { gte: from, lte: to },
    ...(role === null ? {} : role === 'signed_in' ? { role: { not: 'anonymous' } } : { role }),
  };
}

export function eventWhere(
  from: Date,
  to: Date,
  role: string | null,
  kind: AnalyticsEventKind | AnalyticsEventKind[],
): Prisma.AnalyticsEventWhereInput {
  return {
    day: { gte: from, lte: to },
    kind: Array.isArray(kind) ? { in: kind } : kind,
    ...(role === null ? {} : role === 'signed_in' ? { role: { not: 'anonymous' } } : { role }),
  };
}

export async function visitTotals(db: Db, where: Prisma.AnalyticsVisitWhereInput) {
  const [all, bounced, signedIn] = await Promise.all([
    db.analyticsVisit.aggregate({ where, _count: { _all: true }, _sum: { pageViews: true } }),
    db.analyticsVisit.count({ where: { AND: [where, { pageViews: { lte: 1 } }] } }),
    db.analyticsVisit.count({ where: { AND: [where, { role: { not: 'anonymous' } }] } }),
  ]);
  return { visits: all._count._all, pageViews: all._sum.pageViews ?? 0, bounced, signedIn };
}

export function visitsBy<K extends 'day' | 'countryCode' | 'deviceType' | 'os' | 'browser' | 'sourceKind' | 'sourceHost' | 'landingPath' | 'role'>(
  db: Db,
  where: Prisma.AnalyticsVisitWhereInput,
  field: K,
) {
  return db.analyticsVisit.groupBy({
    by: [field],
    where,
    _count: { _all: true },
    _sum: { pageViews: true },
  } as never) as unknown as Promise<({ [P in K]: unknown } & { _count: { _all: number }; _sum: { pageViews: number | null } })[]>;
}

export function visitsByCity(db: Db, where: Prisma.AnalyticsVisitWhereInput) {
  return db.analyticsVisit.groupBy({
    by: ['countryCode', 'city'],
    where: { AND: [where, { city: { not: null } }] },
    _count: { _all: true },
  });
}

export function countryNames(db: Db, codes: string[]) {
  return db.analyticsVisit.findMany({
    where: { countryCode: { in: codes }, country: { not: null } },
    distinct: ['countryCode'],
    select: { countryCode: true, country: true },
  });
}

export function placements(db: Db, where: Prisma.AnalyticsVisitWhereInput) {
  return db.analyticsVisit.findMany({
    where: { AND: [where, { role: { not: 'anonymous' } }] },
    select: { branchIds: true, categoryIds: true, levelIds: true, pageViews: true },
  });
}

export function eventsByHour(db: Db, where: Prisma.AnalyticsEventWhereInput) {
  return db.analyticsEvent.groupBy({ by: ['weekday', 'hour'], where, _count: { _all: true } });
}

export function eventsByPath(db: Db, where: Prisma.AnalyticsEventWhereInput) {
  return db.analyticsEvent.groupBy({
    by: ['path'],
    where,
    _count: { _all: true },
    _sum: { durationMs: true },
    _avg: { scrollPct: true },
  });
}

export function eventsByPathVisit(db: Db, where: Prisma.AnalyticsEventWhereInput) {
  return db.analyticsEvent.groupBy({ by: ['path', 'visitId'], where });
}

export function eventsByTarget(db: Db, where: Prisma.AnalyticsEventWhereInput) {
  return db.analyticsEvent.groupBy({ by: ['path', 'target'], where, _count: { _all: true } });
}

export function eventsByTargetVisit(db: Db, where: Prisma.AnalyticsEventWhereInput) {
  return db.analyticsEvent.groupBy({ by: ['path', 'target', 'visitId'], where });
}

export function eventsByKindTarget(db: Db, where: Prisma.AnalyticsEventWhereInput) {
  return db.analyticsEvent.groupBy({ by: ['kind', 'target'], where, _count: { _all: true } });
}

export function shownTotals(db: Db, from: Date, to: Date) {
  return db.analyticsImpressionDaily.groupBy({
    by: ['path', 'target'],
    where: { day: { gte: from, lte: to } },
    _sum: { visits: true },
  });
}

export function monthlyTotals(db: Db, from: Date, to: Date) {
  return db.analyticsMonthly.findMany({
    where: { month: { gte: from, lte: to } },
    orderBy: [{ month: 'asc' }, { dimension: 'asc' }, { count: 'desc' }],
  });
}

export function contentTitles(db: Db, ids: string[]) {
  return db.educationalContent.findMany({
    where: { id: { in: ids }, deletedAt: null },
    select: { id: true, title: true },
  });
}

export function branchNames(db: Db, ids: string[]) {
  return db.branch.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, name: true } });
}

export function categoryNames(db: Db, ids: string[]) {
  return db.category.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, name: true } });
}

export function levelNames(db: Db, ids: string[]) {
  return db.level.findMany({
    where: { id: { in: ids }, deletedAt: null },
    select: { id: true, name: true, category: { select: { name: true } } },
  });
}

/** The platform's own record of what people did (writes), by action. */
export function actionsByType(db: Db, from: Date, toExclusive: Date) {
  return db.auditLog.groupBy({
    by: ['actionType', 'actorUserId'],
    where: { createdAt: { gte: from, lt: toExclusive }, actionType: { not: { startsWith: 'auth.' } } },
    _count: { _all: true },
  });
}

/** Sign-ins (`auth.login`), with who — used for distinct counts, never returned. */
export function signIns(db: Db, from: Date, toExclusive: Date) {
  return db.auditLog.findMany({
    where: { actionType: 'auth.login', createdAt: { gte: from, lt: toExclusive } },
    select: { actorUserId: true, createdAt: true },
  });
}

/** Live role holders: (user, role), for active accounts. */
export function roleHolders(db: Db) {
  return db.userBranchRole.findMany({
    where: { deletedAt: null, user: { deletedAt: null, accountStatus: 'active' } },
    select: { userId: true, role: { select: { name: true } } },
  });
}

/* ── retention: two years of detail, then monthly totals ─────────────────── */

export function oldestDetailDay(db: Db) {
  return db.analyticsVisit.findFirst({ orderBy: { day: 'asc' }, select: { day: true } });
}

export async function writeMonthly(db: Db, rows: Prisma.AnalyticsMonthlyCreateManyInput[]): Promise<void> {
  if (rows.length > 0) await db.analyticsMonthly.createMany({ data: rows, skipDuplicates: true });
}

export async function deleteDetailBefore(db: Db, dayExclusive: Date): Promise<{ visits: number; shown: number }> {
  const events = await db.analyticsEvent.deleteMany({ where: { day: { lt: dayExclusive } } });
  void events;
  const visits = await db.analyticsVisit.deleteMany({ where: { day: { lt: dayExclusive } } });
  const shown = await db.analyticsImpressionDaily.deleteMany({ where: { day: { lt: dayExclusive } } });
  return { visits: visits.count, shown: shown.count };
}
