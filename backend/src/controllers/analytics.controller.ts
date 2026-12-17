/**
 * R278 — «الإحصائيات». `POST /analytics/events` is what every page sends about
 * its own visit (public: an anonymous visitor's use counts too); `GET
 * /admin/statistics` is the Super Admin's totals.
 */
import type { Request, Response } from 'express';
import { z } from 'zod';

import type { PrismaClient } from '../generated/prisma/client.js';
import type { AppConfig } from '../lib/config.js';
import { createPlaceLookup } from '../lib/geoip.js';
import { isBot } from '../lib/visit-context.js';
import { requireActor } from '../middleware/authenticate.js';
import { readStatistics, recordUsage, setStatisticsExclusion, type Audience } from '../services/analytics.service.js';
import { parse } from './parse.js';

const KINDS = ['page_view', 'page_leave', 'click', 'search', 'play', 'open', 'download'] as const;

const usageSchema = z
  .object({
    visit_id: z.uuid(),
    landing: z
      .object({
        path: z.string().max(400),
        referrer: z.string().max(1000).nullable().optional(),
        src: z.string().max(40).nullable().optional(),
      })
      .strict()
      .optional(),
    events: z
      .array(
        z
          .object({
            kind: z.enum(KINDS),
            path: z.string().min(1).max(400),
            query: z.string().max(400).optional(),
            target: z.string().max(300).optional(),
            duration_ms: z.number().int().min(0).max(86_400_000).optional(),
            scroll_pct: z.number().min(0).max(100).optional(),
            ago_ms: z.number().int().min(0).max(600_000).optional(),
          })
          .strict(),
      )
      .max(60),
    shown: z
      .array(z.object({ path: z.string().min(1).max(400), targets: z.array(z.string().max(300)).max(300) }).strict())
      .max(10)
      .default([]),
  })
  .strict();

/** `POST /analytics/events` — always 204: a page never waits on, or reacts to, its own statistics. */
export function record(prisma: PrismaClient, config: AppConfig) {
  const lookup = createPlaceLookup(config.GEOIP_DB_PATH);
  const ownHost = new URL(config.PUBLIC_BASE_URL).hostname;
  return async (req: Request, res: Response): Promise<void> => {
    res.set('Cache-Control', 'no-store');
    const userAgent = req.header('user-agent');
    if (isBot(userAgent)) {
      res.status(204).end();
      return;
    }
    const body = parse(usageSchema, req.body ?? {});
    // The address is used here, once, and goes no further: not into the
    // database, not into a log line.
    const ip = req.ip ?? '';
    await recordUsage(
      prisma,
      { actor: req.actor ?? null, userAgent, ownHost, place: () => lookup(ip) },
      {
        visitId: body.visit_id,
        landing: body.landing,
        events: body.events.map((e) => ({
          kind: e.kind,
          path: e.path,
          query: e.query,
          target: e.target,
          durationMs: e.duration_ms,
          scrollPct: e.scroll_pct,
          agoMs: e.ago_ms,
        })),
        shown: body.shown,
      },
    );
    res.status(204).end();
  };
}

const AUDIENCES = ['all', 'anonymous', 'signed_in', 'super_admin', 'admin', 'teacher', 'parent', 'student'] as const;
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const statisticsQuery = z
  .object({ from: day, to: day, audience: z.enum(AUDIENCES).default('all') })
  .strict();

/** `GET /admin/statistics?from&to&audience` — Super Admin only. */
export function statistics(prisma: PrismaClient) {
  return async (req: Request, res: Response): Promise<void> => {
    const q = parse(statisticsQuery, req.query);
    res.set('Cache-Control', 'no-store');
    res.json({
      data: await readStatistics(prisma, requireActor(req), {
        from: q.from,
        to: q.to,
        audience: q.audience as Audience,
      }),
    });
  };
}

const exclusionSchema = z.object({ excluded: z.boolean() }).strict();

/** `PUT /admin/statistics/exclusion` — keep the caller's own visits out of the counts (or back in). */
export function exclusion(prisma: PrismaClient) {
  return async (req: Request, res: Response): Promise<void> => {
    const body = parse(exclusionSchema, req.body ?? {});
    res.json({ data: await setStatisticsExclusion(prisma, requireActor(req), body.excluded) });
  };
}
