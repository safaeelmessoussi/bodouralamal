/**
 * R278 — keeps the offline place database current. DB-IP publishes its free
 * «IP to City Lite» on the first of each month; the daily `analytics.retention`
 * job calls this, which downloads only when the file is missing or older than
 * 32 days. The download is the database itself — nothing about any visitor is
 * sent anywhere.
 */
import { createWriteStream } from 'node:fs';
import { mkdir, rename, rm, stat } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';

import { MmdbReader } from './geoip.js';

const MAX_AGE_MS = 32 * 86_400_000;

export function dbIpUrl(year: number, month: number): string {
  return `https://download.db-ip.com/free/dbip-city-lite-${year}-${String(month).padStart(2, '0')}.mmdb.gz`;
}

export async function refreshPlaceDatabase(
  path: string,
  now: Date = new Date(),
  fetcher: typeof fetch = fetch,
): Promise<'fresh' | 'downloaded' | 'unavailable'> {
  try {
    const info = await stat(path);
    if (now.getTime() - info.mtimeMs < MAX_AGE_MS) return 'fresh';
  } catch {
    // missing: download below
  }

  await mkdir(dirname(path), { recursive: true });
  const partial = `${path}.download`;
  // This month's file, else last month's (published on the 1st; a refresh on
  // the 1st itself may come before it).
  const thisMonth = { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 };
  const lastMonth = thisMonth.month === 1 ? { year: thisMonth.year - 1, month: 12 } : { year: thisMonth.year, month: thisMonth.month - 1 };
  for (const { year, month } of [thisMonth, lastMonth]) {
    try {
      const response = await fetcher(dbIpUrl(year, month), { signal: AbortSignal.timeout(10 * 60_000) });
      if (!response.ok || response.body === null) continue;
      await pipeline(Readable.fromWeb(response.body as never), createGunzip(), createWriteStream(partial));
      // Opened once before it replaces anything: a truncated file never goes live.
      MmdbReader.open(partial).close();
      await rename(partial, path);
      return 'downloaded';
    } catch {
      await rm(partial, { force: true });
    }
  }
  return 'unavailable';
}
