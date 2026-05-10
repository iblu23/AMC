-- Migration: add is_featured column to news table (was in schema but never migrated)
ALTER TABLE "news" ADD COLUMN IF NOT EXISTS "is_featured" integer NOT NULL DEFAULT 0;

-- Rebuild indexes to match schema.ts declarations
CREATE UNIQUE INDEX IF NOT EXISTS "news_slug_idx" ON "news" USING btree ("slug");
CREATE INDEX IF NOT EXISTS "news_published_idx" ON "news" USING btree ("is_published");
CREATE INDEX IF NOT EXISTS "news_featured_idx" ON "news" USING btree ("is_featured", "is_published", "published_at");
