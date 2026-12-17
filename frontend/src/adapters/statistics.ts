/**
 * R278 — «الإحصائيات»: `GET /admin/statistics` (Super Admin only). Totals for
 * a period; nothing in it names a person.
 */
import { api } from '../lib/api.js';

export type StatisticsAudience = 'all' | 'anonymous' | 'signed_in' | 'super_admin' | 'admin' | 'teacher' | 'parent' | 'student';

export const STATISTICS_AUDIENCES: readonly StatisticsAudience[] = [
  'all',
  'anonymous',
  'signed_in',
  'super_admin',
  'admin',
  'teacher',
  'parent',
  'student',
];

export interface NamedCount {
  name: string;
  visits: number;
}

export interface Statistics {
  range: { from: string; to: string; audience: StatisticsAudience };
  /** R278 — the reader's own visits are kept out of the counts. */
  viewer_excluded: boolean;
  overview: {
    visits: number;
    page_views: number;
    pages_per_visit: number;
    bounce_rate: number;
    signed_in_visits: number;
    avg_page_seconds: number | null;
  };
  daily: { day: string; visits: number; page_views: number; signed_in_visits: number; sign_ins: number }[];
  hours: { weekday: number; hour: number; page_views: number }[];
  pages: { path: string; views: number; visits: number; avg_seconds: number | null; avg_scroll: number | null }[];
  components: { path: string; target: string; shown: number; clicks: number; clicked_visits: number }[];
  searches: { term: string; path: string; count: number }[];
  content: { content_id: string; title: string | null; plays: number; opens: number; downloads: number }[];
  countries: { code: string | null; name: string | null; visits: number }[];
  cities: { country_code: string | null; city: string; visits: number }[];
  devices: NamedCount[];
  systems: NamedCount[];
  browsers: NamedCount[];
  sources: NamedCount[];
  source_hosts: NamedCount[];
  landing_pages: NamedCount[];
  roles: (NamedCount & { page_views: number })[];
  branches: { id: string; name: string; visits: number }[];
  categories: { id: string; name: string; visits: number }[];
  levels: { id: string; name: string; category_name: string; visits: number }[];
  actions: { action: string; count: number; people: number }[];
  accounts: {
    role: string;
    accounts: number;
    signed_in_7d: number;
    signed_in_30d: number;
    signed_in_period: number;
    not_in_12_months: number;
  }[];
  monthly: { month: string; dimension: string; key: string; count: number }[];
}

export async function fetchStatistics(
  token: string | null,
  query: { from: string; to: string; audience: StatisticsAudience },
): Promise<Statistics> {
  const params = new URLSearchParams({ from: query.from, to: query.to, audience: query.audience });
  const body = await api<{ data: Statistics }>(`/admin/statistics?${params.toString()}`, {
    ...(token ? { token } : {}),
  });
  return body.data;
}

/** R278 — keeps the caller's own visits (while signed in) out of the counts, or back in. */
export async function setStatisticsExclusion(token: string | null, excluded: boolean): Promise<boolean> {
  const body = await api<{ data: { excluded: boolean } }>('/admin/statistics/exclusion', {
    method: 'PUT',
    body: { excluded },
    ...(token ? { token } : {}),
  });
  return body.data.excluded;
}
