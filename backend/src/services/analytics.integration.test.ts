/**
 * R278 — «الإحصائيات», against the real database: what a page reports is
 * counted, nothing names a person or keeps an address, the Super Admin alone
 * reads the totals, and two-year-old detail becomes monthly totals.
 *
 * Every visit here is dated 2031, so nothing else in the suite can be counted
 * with it, and every row is removed afterwards.
 */
import { randomUUID } from 'node:crypto';

import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { loadConfig } from '../lib/config.js';
import { moroccoParts } from '../lib/morocco-clock.js';
import { createPrismaClient, TEST_CONNECTION_LIMIT } from '../lib/prisma.js';
import { actorFor } from '../test-support/actor.js';
import { applyUsageRetention, readStatistics, recordUsage, setStatisticsExclusion } from './analytics.service.js';

const config = loadConfig();
const prisma = createPrismaClient(config.DATABASE_URL, TEST_CONNECTION_LIMIT);
const TAG = '[analytics-test]';
const DAY = new Date('2031-03-05T10:00:00Z');
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const MARRAKECH = { countryCode: 'MA', country: 'Maroc', city: 'Marrakech' };
const IP = '105.66.12.34';

async function person(label: string, role: 'admin' | 'super_admin' | 'student'): Promise<string> {
  const user = await prisma.user.create({
    data: { sex: 'female', nameArabic: `${TAG} ${label}`, accountStatus: 'active' },
  });
  const row = await prisma.role.findUniqueOrThrow({ where: { name: role } });
  await prisma.userBranchRole.create({ data: { userId: user.id, roleId: row.id, branchId: null } });
  return user.id;
}

async function clear(): Promise<void> {
  const window = { gte: new Date('2031-01-01'), lt: new Date('2034-01-01') };
  await prisma.analyticsEvent.deleteMany({ where: { day: window } });
  await prisma.analyticsVisit.deleteMany({ where: { day: window } });
  await prisma.analyticsImpressionDaily.deleteMany({ where: { day: window } });
  await prisma.analyticsMonthly.deleteMany({ where: { month: window } });
  const ids = (await prisma.user.findMany({ where: { nameArabic: { startsWith: TAG } }, select: { id: true } })).map((u) => u.id);
  await prisma.auditLog.deleteMany({ where: { OR: [{ actorUserId: { in: ids } }, { targetId: { in: ids } }] } });
  await prisma.userBranchRole.deleteMany({ where: { userId: { in: ids } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
}

beforeEach(clear);
afterAll(async () => {
  await clear();
  await prisma.$disconnect();
});

const ctx = (actor: Awaited<ReturnType<typeof actorFor>> | null, now = DAY) => ({
  actor,
  userAgent: ANDROID,
  ownHost: 'bodouralamal.com',
  place: () => MARRAKECH,
  now,
});

async function anonymousVisit(): Promise<string> {
  const visitId = randomUUID();
  await recordUsage(prisma, ctx(null), {
    visitId,
    landing: { path: '/resources', referrer: 'https://www.google.com/search?q=x', src: null },
    events: [
      { kind: 'page_view', path: '/resources', query: 'surah_id=20&secret=1' },
      { kind: 'click', path: '/resources', target: 'زر: بحث' },
      { kind: 'search', path: '/resources', target: '  الفاتحة  ' },
      { kind: 'page_leave', path: '/resources', durationMs: 30_000, scrollPct: 80 },
    ],
    shown: [{ path: '/resources', targets: ['زر: بحث', 'link:/calendar'] }],
  });
  await recordUsage(prisma, ctx(null), {
    visitId,
    events: [{ kind: 'page_view', path: `/admin/schedules/${randomUUID()}/sessions` }],
    shown: [],
  });
  return visitId;
}

describe('R278 — what a page reports is counted', () => {
  it('a visit: its place, device and source once; its pages, clicks, searches and time', async () => {
    const visitId = await anonymousVisit();
    const visit = await prisma.analyticsVisit.findUniqueOrThrow({ where: { id: visitId } });
    expect(visit).toMatchObject({
      countryCode: 'MA',
      city: 'Marrakech',
      deviceType: 'mobile',
      os: 'Android',
      browser: 'Chrome',
      sourceKind: 'search',
      sourceHost: 'google.com',
      landingPath: '/resources',
      role: 'anonymous',
      pageViews: 2,
    });
    const events = await prisma.analyticsEvent.findMany({ where: { visitId }, orderBy: { id: 'asc' } });
    expect(events.map((e) => e.kind)).toEqual(['page_view', 'click', 'search', 'page_leave', 'page_view']);
    // Only the query values worth a total; an id in an address becomes `:id`.
    expect(events[0]!.query).toBe('surah_id=20');
    expect(events[4]!.path).toBe('/admin/schedules/:id/sessions');
    expect(events[2]!.target).toBe('الفاتحة');
    expect(events[0]!.hour).toBe(moroccoParts(DAY).hour);
    expect(events[0]!.weekday).toBe(3);
  });

  it('a signed-in visit carries its capacity, never its person; no address is kept anywhere', async () => {
    const studentId = await person('مستفيدة', 'student');
    const student = await actorFor(prisma, studentId);
    const visitId = randomUUID();
    await recordUsage(prisma, ctx(student), {
      visitId,
      events: [{ kind: 'page_view', path: '/dashboard/student' }],
      shown: [],
    });
    const visit = await prisma.analyticsVisit.findUniqueOrThrow({ where: { id: visitId } });
    expect(visit.role).toBe('student');
    const stored = JSON.stringify([visit, await prisma.analyticsEvent.findMany({ where: { visitId } })], (_k, v: unknown) =>
      typeof v === 'bigint' ? String(v) : v,
    );
    expect(stored).not.toContain(studentId);
    expect(stored).not.toContain(IP);
  });
});

describe('R278 — «الإحصائيات»', () => {
  it('is the Super Admin’s alone', async () => {
    const admin = await actorFor(prisma, await person('مسؤولة', 'admin'));
    await expect(readStatistics(prisma, admin, { from: '2031-03-05', to: '2031-03-05', audience: 'all' })).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('totals for a period: visits, pages, time, components shown and clicked, searches, places, sources', async () => {
    const boss = await actorFor(prisma, await person('مشرفة عامة', 'super_admin'));
    await anonymousVisit();
    await recordUsage(prisma, ctx(await actorFor(prisma, await person('مستفيدة', 'student'))), {
      visitId: randomUUID(),
      events: [{ kind: 'page_view', path: '/dashboard/student' }],
      shown: [],
    });

    const s = await readStatistics(prisma, boss, { from: '2031-03-05', to: '2031-03-05', audience: 'all' }, DAY);
    expect(s.overview).toMatchObject({ visits: 2, page_views: 3, signed_in_visits: 1, bounce_rate: 50, avg_page_seconds: 10 });
    expect(s.daily).toEqual([{ day: '2031-03-05', visits: 2, page_views: 3, signed_in_visits: 1, sign_ins: 0 }]);
    expect(s.pages.find((p) => p.path === '/resources')).toEqual({ path: '/resources', views: 1, visits: 1, avg_seconds: 30, avg_scroll: 80 });
    expect(s.components.filter((c) => c.path === '/resources')).toEqual([
      { path: '/resources', target: 'link:/calendar', shown: 1, clicks: 0, clicked_visits: 0 },
      { path: '/resources', target: 'زر: بحث', shown: 1, clicks: 1, clicked_visits: 1 },
    ]);
    expect(s.searches).toEqual([{ term: 'الفاتحة', path: '/resources', count: 1 }]);
    expect(s.countries).toEqual([{ code: 'MA', name: 'Maroc', visits: 2 }]);
    expect(s.cities).toEqual([{ country_code: 'MA', city: 'Marrakech', visits: 2 }]);
    expect(s.sources.map((x) => x.name).sort()).toEqual(['direct', 'search']);
    expect(s.hours).toContainEqual({ weekday: 3, hour: moroccoParts(DAY).hour, page_views: 3 });

    const anonymous = await readStatistics(prisma, boss, { from: '2031-03-05', to: '2031-03-05', audience: 'anonymous' }, DAY);
    expect(anonymous.overview.visits).toBe(1);
    const students = await readStatistics(prisma, boss, { from: '2031-03-05', to: '2031-03-05', audience: 'student' }, DAY);
    expect(students.overview).toMatchObject({ visits: 1, page_views: 1 });
  });

  it('refuses a period that ends before it starts', async () => {
    const boss = await actorFor(prisma, await person('مشرفة عامة', 'super_admin'));
    await expect(readStatistics(prisma, boss, { from: '2031-03-06', to: '2031-03-05', audience: 'all' })).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
    });
  });
});

describe('R278 — «زياراتي»: a person keeps their own visits out', () => {
  it('once excluded, nothing done signed in is counted; and it can be undone', async () => {
    const bossId = await person('مشرفة عامة', 'super_admin');
    const boss = await actorFor(prisma, bossId);
    await expect(setStatisticsExclusion(prisma, boss, true)).resolves.toEqual({ excluded: true });

    const excludedVisit = randomUUID();
    await recordUsage(prisma, ctx(boss), { visitId: excludedVisit, events: [{ kind: 'page_view', path: '/admin' }], shown: [{ path: '/admin', targets: ['button:حفظ'] }] });
    expect(await prisma.analyticsVisit.count({ where: { id: excludedVisit } })).toBe(0);
    expect(await prisma.analyticsEvent.count({ where: { visitId: excludedVisit } })).toBe(0);
    const s = await readStatistics(prisma, boss, { from: '2031-03-05', to: '2031-03-05', audience: 'all' }, DAY);
    expect(s.viewer_excluded).toBe(true);

    await setStatisticsExclusion(prisma, boss, false);
    const countedVisit = randomUUID();
    await recordUsage(prisma, ctx(boss), { visitId: countedVisit, events: [{ kind: 'page_view', path: '/admin' }], shown: [] });
    expect(await prisma.analyticsVisit.count({ where: { id: countedVisit } })).toBe(1);
  });

  it('is a Super Admin’s choice on «الإحصائيات»', async () => {
    const admin = await actorFor(prisma, await person('مسؤولة', 'admin'));
    await expect(setStatisticsExclusion(prisma, admin, true)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});

describe('R278 — two years of detail, then monthly totals', () => {
  it('rolls a month older than two years into totals and deletes its detail; idempotent', async () => {
    const visitId = await anonymousVisit();
    const later = new Date('2033-04-10T12:00:00Z');
    const first = await applyUsageRetention(prisma, later);
    expect(first.months).toBeGreaterThanOrEqual(1);
    expect(await prisma.analyticsVisit.count({ where: { id: visitId } })).toBe(0);
    expect(await prisma.analyticsEvent.count({ where: { visitId } })).toBe(0);
    const march = await prisma.analyticsMonthly.findMany({ where: { month: new Date('2031-03-01') } });
    const total = (dimension: string, key: string) => march.find((m) => m.dimension === dimension && m.key === key)?.count;
    expect(total('visits', 'all')).toBe(1);
    expect(total('visits', 'page_views')).toBe(2);
    expect(total('page', '/resources')).toBe(1);
    expect(total('click', '/resources زر: بحث')).toBe(1);
    expect(total('shown', '/resources link:/calendar')).toBe(1);
    expect(total('country', 'MA')).toBe(1);

    const again = await applyUsageRetention(prisma, later);
    expect(again).toEqual({ months: 0, visits: 0 });
  });

  it('keeps a month younger than two years in detail', async () => {
    const visitId = await anonymousVisit();
    await applyUsageRetention(prisma, new Date('2033-02-10T12:00:00Z'));
    expect(await prisma.analyticsVisit.count({ where: { id: visitId } })).toBe(1);
  });
});
