-- R278 — «الإحصائيات»: a person may keep their own visits out of the counts
-- (the Owner, 2026-12-17: «i don't want my usage to be included in the report»).
ALTER TABLE "user" ADD COLUMN "excluded_from_statistics" BOOLEAN NOT NULL DEFAULT false;
