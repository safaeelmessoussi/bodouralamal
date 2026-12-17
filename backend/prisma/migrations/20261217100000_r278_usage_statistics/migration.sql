-- R278 — «الإحصائيات» (the Owner, 2026-12-17): how the platform is used, in
-- totals only. No user id and no IP address is stored anywhere below; country
-- and city are resolved at the visit and the address is discarded.
-- CreateEnum
CREATE TYPE "analytics_event_kind" AS ENUM ('page_view', 'page_leave', 'click', 'search', 'play', 'open', 'download');

-- CreateTable
CREATE TABLE "analytics_visit" (
    "id" UUID NOT NULL,
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "day" DATE NOT NULL,
    "country_code" VARCHAR(2),
    "country" VARCHAR(80),
    "city" VARCHAR(120),
    "device_type" VARCHAR(16) NOT NULL,
    "os" VARCHAR(32) NOT NULL,
    "browser" VARCHAR(32) NOT NULL,
    "source_kind" VARCHAR(16) NOT NULL,
    "source_host" VARCHAR(120),
    "landing_path" VARCHAR(200) NOT NULL,
    "role" VARCHAR(16) NOT NULL DEFAULT 'anonymous',
    "branch_ids" UUID[],
    "category_ids" UUID[],
    "level_ids" UUID[],
    "page_views" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "analytics_visit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_event" (
    "id" BIGSERIAL NOT NULL,
    "visit_id" UUID NOT NULL,
    "at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "day" DATE NOT NULL,
    "hour" SMALLINT NOT NULL,
    "weekday" SMALLINT NOT NULL,
    "kind" "analytics_event_kind" NOT NULL,
    "path" VARCHAR(200) NOT NULL,
    "query" VARCHAR(200),
    "target" VARCHAR(160),
    "role" VARCHAR(16) NOT NULL DEFAULT 'anonymous',
    "duration_ms" INTEGER,
    "scroll_pct" SMALLINT,

    CONSTRAINT "analytics_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_impression_daily" (
    "day" DATE NOT NULL,
    "path" VARCHAR(200) NOT NULL,
    "target" VARCHAR(160) NOT NULL,
    "visits" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "analytics_impression_daily_pkey" PRIMARY KEY ("day","path","target")
);

-- CreateTable
CREATE TABLE "analytics_monthly" (
    "month" DATE NOT NULL,
    "dimension" VARCHAR(16) NOT NULL,
    "key" VARCHAR(200) NOT NULL,
    "count" INTEGER NOT NULL,
    "duration_ms" BIGINT NOT NULL DEFAULT 0,

    CONSTRAINT "analytics_monthly_pkey" PRIMARY KEY ("month","dimension","key")
);

-- CreateIndex
CREATE INDEX "analytics_visit_day_idx" ON "analytics_visit"("day");

-- CreateIndex
CREATE INDEX "analytics_visit_started_at_idx" ON "analytics_visit"("started_at");

-- CreateIndex
CREATE INDEX "analytics_event_day_kind_idx" ON "analytics_event"("day", "kind");

-- CreateIndex
CREATE INDEX "analytics_event_visit_id_idx" ON "analytics_event"("visit_id");

-- AddForeignKey
ALTER TABLE "analytics_event" ADD CONSTRAINT "analytics_event_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "analytics_visit"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- What the columns may hold, said by the database (TD-6a).
ALTER TABLE "analytics_visit" ADD CONSTRAINT "analytics_visit_device_type_check"
  CHECK ("device_type" IN ('mobile', 'tablet', 'desktop'));
ALTER TABLE "analytics_visit" ADD CONSTRAINT "analytics_visit_source_kind_check"
  CHECK ("source_kind" IN ('direct', 'search', 'social', 'messaging', 'qr', 'internal', 'other'));
ALTER TABLE "analytics_event" ADD CONSTRAINT "analytics_event_hour_check" CHECK ("hour" BETWEEN 0 AND 23);
ALTER TABLE "analytics_event" ADD CONSTRAINT "analytics_event_weekday_check" CHECK ("weekday" BETWEEN 0 AND 6);
ALTER TABLE "analytics_event" ADD CONSTRAINT "analytics_event_scroll_check"
  CHECK ("scroll_pct" IS NULL OR "scroll_pct" BETWEEN 0 AND 100);
ALTER TABLE "analytics_event" ADD CONSTRAINT "analytics_event_duration_check"
  CHECK ("duration_ms" IS NULL OR "duration_ms" >= 0);
