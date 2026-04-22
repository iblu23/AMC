-- Redirects Table Migration
-- Comprehensive URL redirect management with hit tracking

-- Create redirect type enum
CREATE TYPE "redirect_type" AS ENUM ('permanent', 'temporary', 'permanent_repost');

-- Create redirects table
CREATE TABLE IF NOT EXISTS "redirects" (
    "id" SERIAL PRIMARY KEY,
    "source_path" TEXT NOT NULL,
    "destination_path" TEXT NOT NULL,
    "type" "redirect_type" DEFAULT 'permanent' NOT NULL,
    "is_active" INTEGER DEFAULT 1 NOT NULL,
    "hit_count" INTEGER DEFAULT 0 NOT NULL,
    "last_hit_at" TIMESTAMP,
    "notes" TEXT,
    "created_at" TIMESTAMP DEFAULT NOW() NOT NULL,
    "updated_at" TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Create indexes for performance
CREATE UNIQUE INDEX IF NOT EXISTS "redirects_source_path_unique_idx" ON "redirects" ("source_path");
CREATE INDEX IF NOT EXISTS "redirects_source_path_idx" ON "redirects" ("source_path");
CREATE INDEX IF NOT EXISTS "redirects_destination_idx" ON "redirects" ("destination_path");
CREATE INDEX IF NOT EXISTS "redirects_active_idx" ON "redirects" ("is_active");
CREATE INDEX IF NOT EXISTS "redirects_last_hit_idx" ON "redirects" ("last_hit_at");

-- Add trigger for auto-updating updated_at
CREATE OR REPLACE FUNCTION update_redirects_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS redirects_updated_at_trigger ON "redirects";
CREATE TRIGGER redirects_updated_at_trigger
    BEFORE UPDATE ON "redirects"
    FOR EACH ROW
    EXECUTE FUNCTION update_redirects_updated_at();
