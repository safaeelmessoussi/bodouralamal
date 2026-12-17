/**
 * **SRS Revision 278 — «الإحصائيات»** (the Owner, 2026-12-17: «as much details
 * as possible in الإحصائيات for the Super Admin that can help me have a deep
 * idea of the usage of the platform»). Super Admin only.
 *
 * One period and one audience at the top; below, in the order a reader asks:
 * how much (visits, pages, time), when (day by day, hour by weekday), what
 * (pages, components shown and clicked — «never clicked» is the Owner's own
 * question —, searches, recordings and files), from where (countries, cities,
 * devices, sources), who in totals (roles, accounts, branches, Categories,
 * Levels, what they did), and what older months left.
 *
 * Totals only: nothing on this page names a person (the Owner's choice).
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import {
  fetchStatistics,
  setStatisticsExclusion,
  STATISTICS_AUDIENCES,
  type NamedCount,
  type Statistics,
  type StatisticsAudience,
} from '../../adapters/statistics.js';
import { AdminLayout } from '../../components/admin/admin-layout.js';
import { levelLabel } from '../../components/scope/level-select.js';
import { Button } from '../../components/ui/button.js';
import { DataTable, type Column } from '../../components/ui/data-table.js';
import { ChoiceField, DateField, SelectField } from '../../components/ui/field.js';
import { useSession } from '../../contexts/session.js';
import { t } from '../../i18n/index.js';
import { ADMIN_MODULES } from '../../lib/admin-modules.js';
import { isDeviceExcluded, setDeviceExcluded } from '../../lib/analytics.js';
import { addDays, toIsoDate } from '../../lib/dates.js';
import { formatDate } from '../../lib/format-date.js';
import { STUDENT_MODULES } from '../../lib/student-modules.js';
import { TEACHER_MODULES } from '../../lib/teacher-modules.js';

const PRESETS = ['7', '30', '90', '365', 'custom'] as const;
type Preset = (typeof PRESETS)[number];

const WEEKDAY_KEYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;

const num = (n: number): string => n.toLocaleString('en-US');

/* ── naming what the totals count ─────────────────────────────────────── */

const PUBLIC_PAGES: Record<string, string> = {
  '/': 'admin.statistics.page.landing',
  '/calendar': 'admin.statistics.page.calendar',
  '/resources': 'admin.statistics.page.resources',
  '/login': 'admin.statistics.page.login',
  '/register': 'admin.statistics.page.register',
  '/privacy': 'admin.statistics.page.privacy',
  '/terms': 'admin.statistics.page.terms',
  '/profile': 'admin.statistics.page.profile',
  '/classroom/:id': 'admin.statistics.page.classroom',
  '/dashboard/student': 'admin.statistics.page.studentHome',
  '/teacher': 'admin.statistics.page.teacherHome',
  '/admin': 'admin.statistics.page.adminHome',
};

/** A page template's Arabic name, from the menus that already name it. */
export function pageName(path: string): string {
  const known = PUBLIC_PAGES[path];
  if (known) return t(known);
  for (const m of [...ADMIN_MODULES, ...TEACHER_MODULES, ...STUDENT_MODULES]) {
    if (m.path === path) return t(m.labelKey);
  }
  // The deepest menu entry the address sits under («حصص الجدول» lives under
  // «الجدولة», not under «لوحة التحكم» at /admin).
  const parent = [...ADMIN_MODULES, ...TEACHER_MODULES, ...STUDENT_MODULES]
    .filter((m) => path.startsWith(`${m.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0];
  return parent ? `${t(parent.labelKey)} ← ${path.slice(parent.path.length + 1)}` : path;
}

function PageCell({ path }: { path: string }): ReactNode {
  const name = pageName(path);
  return name === path ? (
    <bdi dir="ltr">{path}</bdi>
  ) : (
    <span>
      {name} <bdi dir="ltr" className="muted stats__path">{path}</bdi>
    </span>
  );
}

const KIND_PREFIX: Record<string, string> = {
  link: 'admin.statistics.kind.link',
  button: 'admin.statistics.kind.button',
  tab: 'admin.statistics.kind.tab',
  menu: 'admin.statistics.kind.menu',
  switch: 'admin.statistics.kind.switch',
  select: 'admin.statistics.kind.select',
  disclosure: 'admin.statistics.kind.disclosure',
  text: 'admin.statistics.kind.input',
  input: 'admin.statistics.kind.input',
  search: 'admin.statistics.kind.search',
  checkbox: 'admin.statistics.kind.checkbox',
  radio: 'admin.statistics.kind.radio',
};

/** «زر: حفظ» from `button:حفظ`; a table row's link is «رابط في صف». */
export function componentName(target: string): string {
  const at = target.indexOf(':');
  if (at < 0) return target;
  const kind = target.slice(0, at);
  const label = target.slice(at + 1);
  const prefix = KIND_PREFIX[kind];
  if (!prefix) return target;
  if (label === '(صف)') return t('admin.statistics.rowComponent').replace('{kind}', t(prefix));
  return `${t(prefix)}: ${label}`;
}

const ACTION_AREAS: Record<string, string> = {
  attendance: 'admin.statistics.area.attendance',
  quran: 'admin.statistics.area.quran',
  content: 'admin.statistics.area.content',
  session: 'admin.statistics.area.session',
  courseschedule: 'admin.statistics.area.schedule',
  enrollment: 'admin.statistics.area.enrollment',
  assessment: 'admin.statistics.area.assessment',
  grade: 'admin.statistics.area.grade',
  exam: 'admin.statistics.area.exam',
  user: 'admin.statistics.area.user',
  event: 'admin.statistics.area.event',
  approval: 'admin.statistics.area.approval',
  consent: 'admin.statistics.area.consent',
  recording: 'admin.statistics.area.recording',
  teachinggroup: 'admin.statistics.area.circle',
  administrativegroup: 'admin.statistics.area.group',
};

function actionArea(action: string): string {
  const prefix = action.split('.')[0]?.replace(/[_-]/g, '').toLowerCase() ?? '';
  const key = ACTION_AREAS[prefix];
  return key ? t(key) : t('admin.statistics.area.other');
}

let regionNames: Intl.DisplayNames | null = null;
function countryName(code: string | null, fallback: string | null): string {
  if (!code) return t('admin.statistics.unknownPlace');
  try {
    regionNames ??= new Intl.DisplayNames(['ar'], { type: 'region' });
    return regionNames.of(code) ?? fallback ?? code;
  } catch {
    return fallback ?? code;
  }
}

const nameKey = (group: string, name: string): string => {
  const key = `admin.statistics.${group}.${name}`;
  const value = t(key);
  return value === key ? name : value;
};

/* ── small pieces ─────────────────────────────────────────────────────── */

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }): ReactNode {
  return (
    <div className="details__item stats__tile">
      <dt>{label}</dt>
      <dd>{value}</dd>
      {hint ? <dd className="muted stats__hint">{hint}</dd> : null}
    </div>
  );
}

/** A share as a bar beside its number: the number is the reading, the bar the glance. */
function Bars({ rows, label }: { rows: { name: string; value: number }[]; label: string }): ReactNode {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = rows.reduce((n, r) => n + r.value, 0);
  if (rows.length === 0) return <p className="muted">{t('admin.statistics.none')}</p>;
  return (
    <ul className="stats__bars" aria-label={label}>
      {rows.map((r) => (
        <li key={r.name} className="stats__bar-row">
          <span className="stats__bar-name">{r.name}</span>
          <span className="stats__bar-track" aria-hidden="true">
            <span className="stats__bar-fill" style={{ inlineSize: `${(100 * r.value) / max}%` }} />
          </span>
          <span className="stats__bar-value">
            {num(r.value)}
            <span className="muted"> ({total > 0 ? Math.round((100 * r.value) / total) : 0}%)</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Section({ id, title, hint, children }: { id: string; title: string; hint?: string; children: ReactNode }): ReactNode {
  return (
    <section className="card stats__section" aria-labelledby={`stats-${id}`}>
      <h2 id={`stats-${id}`}>{title}</h2>
      {hint ? <p className="field__hint">{hint}</p> : null}
      {children}
    </section>
  );
}

/** A table of totals; past `pageSize` rows it is paged (the components of every page run to hundreds). */
function Table<T>({ caption, columns, rows, rowKey, pageSize }: { caption: string; columns: Column<T>[]; rows: T[]; rowKey: (r: T) => string; pageSize?: number }): ReactNode {
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [rows]);
  if (pageSize === undefined || rows.length <= pageSize) {
    return <DataTable caption={caption} columns={columns} rows={rows} rowKey={rowKey} status="ready" />;
  }
  return (
    <DataTable
      caption={caption}
      columns={columns}
      rows={rows.slice((page - 1) * pageSize, page * pageSize)}
      rowKey={rowKey}
      status="ready"
      pagination={{ page, pageSize, total: rows.length, onPage: setPage }}
    />
  );
}

/** Visits day by day: one column a day, the number on hover and in the table below it. */
function DailyChart({ daily, from, to }: { daily: Statistics['daily']; from: string; to: string }): ReactNode {
  const byDay = new Map(daily.map((d) => [d.day, d]));
  const days: string[] = [];
  for (let d = new Date(`${from}T00:00:00`); toIsoDate(d) <= to && days.length < 400; d = addDays(d, 1)) days.push(toIsoDate(d));
  const max = Math.max(1, ...daily.map((d) => d.visits));
  return (
    <div className="stats__daily" role="img" aria-label={t('admin.statistics.dailyChart')} tabIndex={0}>
      {days.map((day) => {
        const row = byDay.get(day);
        const visits = row?.visits ?? 0;
        const signedIn = row?.signed_in_visits ?? 0;
        return (
          <span
            key={day}
            className="stats__day"
            title={`${formatDate(day)} — ${t('admin.statistics.col.visits')}: ${visits}`}
          >
            <span className="stats__day-fill" style={{ blockSize: `${(100 * visits) / max}%` }}>
              <span className="stats__day-signed" style={{ blockSize: visits > 0 ? `${(100 * signedIn) / visits}%` : '0' }} />
            </span>
          </span>
        );
      })}
    </div>
  );
}

/** Page views by weekday and hour: the darker, the busier. */
function HourGrid({ hours }: { hours: Statistics['hours'] }): ReactNode {
  const counts = new Map(hours.map((h) => [`${h.weekday}:${h.hour}`, h.page_views]));
  const max = Math.max(1, ...hours.map((h) => h.page_views));
  const level = (n: number): number => (n === 0 ? 0 : Math.min(4, Math.ceil((4 * n) / max)));
  const busiest = [...hours].sort((a, b) => b.page_views - a.page_views).slice(0, 3);
  return (
    <>
      <div className="stats__hours" role="img" aria-label={t('admin.statistics.hoursChart')} tabIndex={0}>
        <span />
        {Array.from({ length: 24 }, (_, h) => (
          <span key={`h${h}`} className="stats__hour-label">
            {h % 3 === 0 ? String(h) : ''}
          </span>
        ))}
        {WEEKDAY_KEYS.map((day, w) => (
          <div key={day} className="stats__hour-row">
            <span className="stats__weekday">{t(`admin.schedules.day_${day}`)}</span>
            {Array.from({ length: 24 }, (_, h) => {
              const n = counts.get(`${w}:${h}`) ?? 0;
              return (
                <span
                  key={h}
                  className={`stats__hour stats__hour--${level(n)}`}
                  title={`${t(`admin.schedules.day_${day}`)} ${String(h).padStart(2, '0')}:00 — ${n}`}
                />
              );
            })}
          </div>
        ))}
      </div>
      {busiest.length > 0 ? (
        <p className="field__hint">
          {t('admin.statistics.busiest')}{' '}
          {busiest
            .map((b) => `${t(`admin.schedules.day_${WEEKDAY_KEYS[b.weekday]!}`)} ${String(b.hour).padStart(2, '0')}:00 (${b.page_views})`)
            .join(t('common.listSeparator'))}
        </p>
      ) : null}
    </>
  );
}

/**
 * **R278 — «زياراتي»** (the Owner: «a button removing my navigations from the
 * counts, as i use the platform frequently from my phone and from this
 * laptop»). Two halves, because a visit is counted before anyone signs in:
 * the ACCOUNT (the server drops whatever this person does signed in, on any
 * device) and THIS DEVICE (the browser stops reporting, signed in or not).
 * One button sets both; it is pressed once on each device.
 */
function MyVisits({ accountExcluded, onAccount }: { accountExcluded: boolean; onAccount: (excluded: boolean) => Promise<void> }): ReactNode {
  const [deviceExcluded, setDevice] = useState(isDeviceExcluded());
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const both = accountExcluded && deviceExcluded;
  const apply = async (excluded: boolean): Promise<void> => {
    setBusy(true);
    setFailed(false);
    try {
      await onAccount(excluded);
      setDeviceExcluded(excluded);
      setDevice(excluded);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="card stats__section stats__mine" aria-labelledby="stats-mine" data-my-visits={both ? 'excluded' : 'counted'}>
      <h2 id="stats-mine">{t('admin.statistics.mine.title')}</h2>
      <p>
        {t(both ? 'admin.statistics.mine.excluded' : accountExcluded ? 'admin.statistics.mine.deviceCounted' : 'admin.statistics.mine.counted')}
      </p>
      <p className="field__hint">{t('admin.statistics.mine.hint')}</p>
      {failed ? (
        <p className="state" role="alert">
          {t('common.loadFailed')}
        </p>
      ) : null}
      <Button variant={both ? 'secondary' : 'primary'} disabled={busy} onClick={() => void apply(!both)}>
        {t(both ? 'admin.statistics.mine.include' : 'admin.statistics.mine.exclude')}
      </Button>
    </section>
  );
}

/* ── the page ─────────────────────────────────────────────────────────── */

export function StatisticsPage(): ReactNode {
  const { accessToken } = useSession();
  const today = toIsoDate(new Date());
  const [preset, setPreset] = useState<Preset>('30');
  const [from, setFrom] = useState(toIsoDate(addDays(new Date(), -29)));
  const [to, setTo] = useState(today);
  const [audience, setAudience] = useState<StatisticsAudience>('all');
  const [data, setData] = useState<Statistics | null>(null);
  const [failed, setFailed] = useState(false);
  const [componentPage, setComponentPage] = useState('');
  const [neverOnly, setNeverOnly] = useState(false);

  const load = useCallback(async () => {
    if (!from || !to) return;
    setFailed(false);
    try {
      setData(await fetchStatistics(accessToken, { from, to, audience }));
    } catch {
      setFailed(true);
    }
  }, [accessToken, from, to, audience]);

  useEffect(() => {
    void load();
  }, [load]);

  const choosePreset = (value: string): void => {
    const next = value as Preset;
    setPreset(next);
    if (next !== 'custom') {
      setFrom(toIsoDate(addDays(new Date(), -(Number(next) - 1))));
      setTo(toIsoDate(new Date()));
    }
  };

  const components = useMemo(() => {
    const rows = data?.components ?? [];
    return rows.filter((c) => (componentPage === '' || c.path === componentPage) && (!neverOnly || c.clicks === 0));
  }, [data, componentPage, neverOnly]);

  const named = (rows: NamedCount[], group: string) => rows.map((r) => ({ name: nameKey(group, r.name), value: r.visits }));

  return (
    <AdminLayout title={t('admin.nav.statistics')} lede={t('admin.statistics.lede')}>
      <div className="datatable__toolbar stats__filters">
        <SelectField
          label={t('admin.statistics.period')}
          value={preset}
          onChange={choosePreset}
          options={PRESETS.map((p) => ({ value: p, label: t(`admin.statistics.preset.${p}`) }))}
        />
        <DateField label={t('admin.statistics.from')} value={from} max={to} onChange={(v) => { setPreset('custom'); setFrom(v); }} />
        <DateField label={t('admin.statistics.to')} value={to} min={from} max={today} onChange={(v) => { setPreset('custom'); setTo(v); }} />
        <SelectField
          label={t('admin.statistics.audience')}
          value={audience}
          onChange={(v) => setAudience(v as StatisticsAudience)}
          options={STATISTICS_AUDIENCES.map((a) => ({ value: a, label: t(`admin.statistics.audienceOption.${a}`) }))}
        />
      </div>

      {failed ? (
        <div className="state" role="alert">
          <p>{t('common.loadFailed')}</p>
          <Button variant="secondary" onClick={() => void load()}>
            {t('admin.statistics.retry')}
          </Button>
        </div>
      ) : data === null ? (
        <p className="state" role="status">
          {t('common.loading')}
        </p>
      ) : (
        <div className="stats" data-statistics>
          <MyVisits
            accountExcluded={data.viewer_excluded}
            onAccount={async (excluded) => {
              const now = await setStatisticsExclusion(accessToken, excluded);
              setData((d) => (d === null ? d : { ...d, viewer_excluded: now }));
            }}
          />
          <Section id="overview" title={t('admin.statistics.overview')}>
            <dl className="details details--tiles stats__tiles">
              <Tile label={t('admin.statistics.visits')} value={num(data.overview.visits)} hint={t('admin.statistics.visitsHint')} />
              <Tile label={t('admin.statistics.pageViews')} value={num(data.overview.page_views)} />
              <Tile label={t('admin.statistics.pagesPerVisit')} value={String(data.overview.pages_per_visit)} />
              <Tile
                label={t('admin.statistics.avgTime')}
                value={data.overview.avg_page_seconds === null ? '—' : t('admin.statistics.seconds').replace('{n}', String(data.overview.avg_page_seconds))}
              />
              <Tile label={t('admin.statistics.bounce')} value={`${data.overview.bounce_rate}%`} hint={t('admin.statistics.bounceHint')} />
              <Tile label={t('admin.statistics.signedInVisits')} value={num(data.overview.signed_in_visits)} />
            </dl>
          </Section>

          <Section id="daily" title={t('admin.statistics.daily')} hint={t('admin.statistics.dailyHint')}>
            <DailyChart daily={data.daily} from={data.range.from} to={data.range.to} />
            <details className="stats__more">
              <summary>{t('admin.statistics.showTable')}</summary>
              <Table
                caption={t('admin.statistics.daily')}
                rows={data.daily}
                rowKey={(r) => r.day}
                columns={[
                  { key: 'day', header: t('admin.statistics.col.day'), cell: (r) => <time dateTime={r.day}>{formatDate(r.day)}</time>, sortValue: (r) => r.day },
                  { key: 'visits', header: t('admin.statistics.col.visits'), numeric: true, cell: (r) => num(r.visits) },
                  { key: 'page_views', header: t('admin.statistics.col.pageViews'), numeric: true, cell: (r) => num(r.page_views) },
                  { key: 'signed_in_visits', header: t('admin.statistics.col.signedIn'), numeric: true, cell: (r) => num(r.signed_in_visits) },
                  { key: 'sign_ins', header: t('admin.statistics.col.signIns'), numeric: true, cell: (r) => num(r.sign_ins) },
                ]}
              />
            </details>
          </Section>

          <Section id="hours" title={t('admin.statistics.hours')} hint={t('admin.statistics.hoursHint')}>
            <HourGrid hours={data.hours} />
          </Section>

          <Section id="pages" title={t('admin.statistics.pages')} hint={t('admin.statistics.pagesHint')}>
            <Table
              caption={t('admin.statistics.pages')}
              rows={data.pages}
              rowKey={(r) => r.path}
              columns={[
                { key: 'path', header: t('admin.statistics.col.page'), wide: true, cell: (r) => <PageCell path={r.path} />, sortValue: (r) => pageName(r.path) },
                { key: 'views', header: t('admin.statistics.col.pageViews'), numeric: true, cell: (r) => num(r.views) },
                { key: 'visits', header: t('admin.statistics.col.visits'), numeric: true, cell: (r) => num(r.visits) },
                { key: 'avg_seconds', header: t('admin.statistics.col.avgTime'), numeric: true, cell: (r) => (r.avg_seconds === null ? '—' : t('admin.statistics.seconds').replace('{n}', String(r.avg_seconds))), sortValue: (r) => r.avg_seconds ?? -1 },
                { key: 'avg_scroll', header: t('admin.statistics.col.scroll'), numeric: true, cell: (r) => (r.avg_scroll === null ? '—' : `${r.avg_scroll}%`), sortValue: (r) => r.avg_scroll ?? -1 },
              ]}
            />
          </Section>

          <Section id="components" title={t('admin.statistics.components')} hint={t('admin.statistics.componentsHint')}>
            <div className="datatable__toolbar">
              <SelectField
                label={t('admin.statistics.col.page')}
                value={componentPage}
                onChange={setComponentPage}
                options={[
                  { value: '', label: t('admin.statistics.allPages') },
                  ...[...new Set(data.components.map((c) => c.path))].sort().map((p) => ({ value: p, label: pageName(p) })),
                ]}
              />
              <ChoiceField
                label={t('admin.statistics.neverClicked')}
                checked={neverOnly}
                onChange={setNeverOnly}
              />
            </div>
            <Table
              caption={t('admin.statistics.components')}
              rows={components}
              pageSize={50}
              rowKey={(r) => `${r.path} ${r.target}`}
              columns={[
                { key: 'path', header: t('admin.statistics.col.page'), cell: (r) => <PageCell path={r.path} />, sortValue: (r) => pageName(r.path) },
                { key: 'target', header: t('admin.statistics.col.component'), wide: true, cell: (r) => componentName(r.target), sortValue: (r) => componentName(r.target) },
                { key: 'shown', header: t('admin.statistics.col.shown'), numeric: true, cell: (r) => num(r.shown) },
                { key: 'clicked_visits', header: t('admin.statistics.col.clickedVisits'), numeric: true, cell: (r) => num(r.clicked_visits) },
                { key: 'clicks', header: t('admin.statistics.col.clicks'), numeric: true, cell: (r) => num(r.clicks) },
                {
                  key: 'rate',
                  header: t('admin.statistics.col.rate'),
                  numeric: true,
                  cell: (r) => (r.shown > 0 ? `${Math.round((100 * r.clicked_visits) / r.shown)}%` : '—'),
                  sortValue: (r) => (r.shown > 0 ? r.clicked_visits / r.shown : -1),
                },
              ]}
            />
          </Section>

          <Section id="searches" title={t('admin.statistics.searches')}>
            <Table
              caption={t('admin.statistics.searches')}
              rows={data.searches}
              rowKey={(r) => `${r.path} ${r.term}`}
              columns={[
                { key: 'term', header: t('admin.statistics.col.term'), wide: true, cell: (r) => <bdi>{r.term}</bdi> },
                { key: 'path', header: t('admin.statistics.col.page'), cell: (r) => <PageCell path={r.path} />, sortValue: (r) => pageName(r.path) },
                { key: 'count', header: t('admin.statistics.col.count'), numeric: true, cell: (r) => num(r.count) },
              ]}
            />
          </Section>

          <Section id="content" title={t('admin.statistics.content')} hint={t('admin.statistics.contentHint')}>
            <Table
              caption={t('admin.statistics.content')}
              rows={data.content}
              rowKey={(r) => r.content_id}
              columns={[
                { key: 'title', header: t('admin.statistics.col.title'), wide: true, cell: (r) => r.title ?? t('admin.statistics.removedContent'), sortValue: (r) => r.title ?? '' },
                { key: 'plays', header: t('admin.statistics.col.plays'), numeric: true, cell: (r) => num(r.plays) },
                { key: 'opens', header: t('admin.statistics.col.opens'), numeric: true, cell: (r) => num(r.opens) },
                { key: 'downloads', header: t('admin.statistics.col.downloads'), numeric: true, cell: (r) => num(r.downloads) },
              ]}
            />
          </Section>

          <Section id="places" title={t('admin.statistics.places')} hint={t('admin.statistics.placesHint')}>
            <div className="stats__columns">
              <Bars
                label={t('admin.statistics.countries')}
                rows={data.countries.map((c) => ({ name: countryName(c.code, c.name), value: c.visits }))}
              />
              <Table
                caption={t('admin.statistics.cities')}
                rows={data.cities}
                rowKey={(r) => `${r.country_code ?? ''} ${r.city}`}
                columns={[
                  { key: 'city', header: t('admin.statistics.col.city'), cell: (r) => <bdi>{r.city}</bdi> },
                  { key: 'country', header: t('admin.statistics.col.country'), cell: (r) => countryName(r.country_code, null), sortValue: (r) => countryName(r.country_code, null) },
                  { key: 'visits', header: t('admin.statistics.col.visits'), numeric: true, cell: (r) => num(r.visits) },
                ]}
              />
            </div>
            <p className="muted stats__credit">
              <a href="https://db-ip.com" target="_blank" rel="noreferrer noopener">
                IP Geolocation by DB-IP
              </a>
            </p>
          </Section>

          <Section id="devices" title={t('admin.statistics.devices')}>
            <div className="stats__columns">
              <Bars label={t('admin.statistics.deviceType')} rows={named(data.devices, 'device')} />
              <Bars label={t('admin.statistics.system')} rows={named(data.systems, 'os')} />
              <Bars label={t('admin.statistics.browserLabel')} rows={named(data.browsers, 'browser')} />
            </div>
          </Section>

          <Section id="sources" title={t('admin.statistics.sources')} hint={t('admin.statistics.sourcesHint')}>
            <div className="stats__columns">
              <Bars label={t('admin.statistics.sourceKind')} rows={named(data.sources, 'source')} />
              <Bars label={t('admin.statistics.sourceHosts')} rows={data.source_hosts.map((h) => ({ name: h.name, value: h.visits }))} />
              <Bars label={t('admin.statistics.landing')} rows={data.landing_pages.map((h) => ({ name: pageName(h.name), value: h.visits }))} />
            </div>
          </Section>

          <Section id="people" title={t('admin.statistics.people')} hint={t('admin.statistics.peopleHint')}>
            <Bars
              label={t('admin.statistics.byRole')}
              rows={data.roles.map((r) => ({ name: r.name === 'anonymous' ? t('admin.statistics.audienceOption.anonymous') : t(`roles.${r.name}`), value: r.visits }))}
            />
            <Table
              caption={t('admin.statistics.accounts')}
              rows={data.accounts}
              rowKey={(r) => r.role}
              columns={[
                { key: 'role', header: t('admin.statistics.col.role'), cell: (r) => t(`roles.${r.role}`) },
                { key: 'accounts', header: t('admin.statistics.col.accounts'), numeric: true, cell: (r) => num(r.accounts) },
                { key: 'signed_in_7d', header: t('admin.statistics.col.signed7'), numeric: true, cell: (r) => num(r.signed_in_7d) },
                { key: 'signed_in_30d', header: t('admin.statistics.col.signed30'), numeric: true, cell: (r) => num(r.signed_in_30d) },
                { key: 'signed_in_period', header: t('admin.statistics.col.signedPeriod'), numeric: true, cell: (r) => num(r.signed_in_period) },
                { key: 'not_in_12_months', header: t('admin.statistics.col.notIn12'), numeric: true, cell: (r) => num(r.not_in_12_months) },
              ]}
            />
            <div className="stats__columns">
              <Bars label={t('admin.statistics.byBranch')} rows={data.branches.map((b) => ({ name: b.name, value: b.visits }))} />
              <Bars label={t('admin.statistics.byCategory')} rows={data.categories.map((c) => ({ name: c.name, value: c.visits }))} />
              <Bars label={t('admin.statistics.byLevel')} rows={data.levels.map((l) => ({ name: levelLabel(l), value: l.visits }))} />
            </div>
          </Section>

          <Section id="actions" title={t('admin.statistics.actions')} hint={t('admin.statistics.actionsHint')}>
            <Table
              caption={t('admin.statistics.actions')}
              rows={data.actions}
              rowKey={(r) => r.action}
              columns={[
                { key: 'area', header: t('admin.statistics.col.area'), cell: (r) => actionArea(r.action), sortValue: (r) => actionArea(r.action) },
                { key: 'action', header: t('admin.statistics.col.action'), cell: (r) => <bdi dir="ltr" className="stats__path">{r.action}</bdi> },
                { key: 'count', header: t('admin.statistics.col.count'), numeric: true, cell: (r) => num(r.count) },
                { key: 'people', header: t('admin.statistics.col.people'), numeric: true, cell: (r) => num(r.people) },
              ]}
            />
          </Section>

          {data.monthly.length > 0 ? (
            <Section id="monthly" title={t('admin.statistics.monthly')} hint={t('admin.statistics.monthlyHint')}>
              <Table
                caption={t('admin.statistics.monthly')}
                rows={data.monthly}
                rowKey={(r) => `${r.month} ${r.dimension} ${r.key}`}
                columns={[
                  { key: 'month', header: t('admin.statistics.col.month'), cell: (r) => <bdi dir="ltr">{r.month}</bdi> },
                  { key: 'dimension', header: t('admin.statistics.col.dimension'), cell: (r) => nameKey('dimension', r.dimension) },
                  { key: 'key', header: t('admin.statistics.col.key'), wide: true, cell: (r) => <bdi>{r.key}</bdi> },
                  { key: 'count', header: t('admin.statistics.col.count'), numeric: true, cell: (r) => num(r.count) },
                ]}
              />
            </Section>
          ) : null}
        </div>
      )}
    </AdminLayout>
  );
}
