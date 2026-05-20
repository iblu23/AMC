-- Repair: content_locations scheduling columns (idempotent)
-- Fixes 42703 when generating local SEO pages before 0035/0057 were applied.

ALTER TABLE "content_locations"
    ADD COLUMN IF NOT EXISTS "scheduled_publish_at" timestamp,
    ADD COLUMN IF NOT EXISTS "auto_expire_at" timestamp;

CREATE INDEX IF NOT EXISTS "content_locations_sched_idx"
    ON "content_locations" ("scheduled_publish_at");

CREATE INDEX IF NOT EXISTS "content_locations_expire_idx"
    ON "content_locations" ("auto_expire_at");
