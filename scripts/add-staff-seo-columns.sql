-- Add SEO columns to staff table (idempotent)
-- Mirrors the SEO columns already present on the procedures table

ALTER TABLE staff ADD COLUMN IF NOT EXISTS slug TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS seo_title TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS seo_description TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS seo_keywords TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS canonical_url TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS og_title TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS og_description TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS og_image_url TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS og_image_alt TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS image_alt TEXT;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS seo_score INTEGER DEFAULT 0;
ALTER TABLE staff ADD COLUMN IF NOT EXISTS seo_data JSONB;

-- Unique index on slug (only for non-null values)
CREATE UNIQUE INDEX IF NOT EXISTS staff_slug_idx ON staff (slug) WHERE slug IS NOT NULL;
