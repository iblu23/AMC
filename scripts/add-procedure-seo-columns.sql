-- Add SEO columns to procedures table
-- Idempotent: safe to run multiple times

ALTER TABLE procedures
  ADD COLUMN IF NOT EXISTS seo_title TEXT,
  ADD COLUMN IF NOT EXISTS seo_description TEXT,
  ADD COLUMN IF NOT EXISTS seo_keywords TEXT,
  ADD COLUMN IF NOT EXISTS canonical_url TEXT,
  ADD COLUMN IF NOT EXISTS og_title TEXT,
  ADD COLUMN IF NOT EXISTS og_description TEXT,
  ADD COLUMN IF NOT EXISTS og_image_url TEXT,
  ADD COLUMN IF NOT EXISTS og_image_alt TEXT,
  ADD COLUMN IF NOT EXISTS image_alt TEXT,
  ADD COLUMN IF NOT EXISTS seo_score INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS seo_data JSONB DEFAULT '{}';

-- Index for fast slug lookups (already exists from schema, but ensure it)
-- CREATE UNIQUE INDEX IF NOT EXISTS procedures_slug_idx ON procedures(slug);

-- Index for SEO score filtering in admin
CREATE INDEX IF NOT EXISTS procedures_seo_score_idx ON procedures(seo_score);
