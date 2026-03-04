-- Add normalized SEO metadata storage for procedures and slug redirect history
-- Idempotent and backward compatible migration

CREATE TABLE IF NOT EXISTS procedure_seo_metadata (
    id SERIAL PRIMARY KEY,
    procedure_id INTEGER NOT NULL REFERENCES procedures(id) ON DELETE CASCADE,
    meta_title TEXT,
    meta_description TEXT,
    seo_keywords TEXT,
    canonical_url TEXT,
    og_title TEXT,
    og_description TEXT,
    og_image_url TEXT,
    og_image_alt TEXT,
    image_alt TEXT,
    seo_score INTEGER DEFAULT 0,
    seo_data JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT procedure_seo_metadata_procedure_unique_idx UNIQUE (procedure_id)
);

CREATE INDEX IF NOT EXISTS procedure_seo_metadata_canonical_idx
    ON procedure_seo_metadata (canonical_url);

CREATE TABLE IF NOT EXISTS procedure_slug_redirects (
    id SERIAL PRIMARY KEY,
    procedure_id INTEGER NOT NULL REFERENCES procedures(id) ON DELETE CASCADE,
    old_slug TEXT NOT NULL,
    new_slug TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT procedure_slug_redirects_old_slug_unique_idx UNIQUE (old_slug)
);

CREATE INDEX IF NOT EXISTS procedure_slug_redirects_procedure_idx
    ON procedure_slug_redirects (procedure_id);

CREATE INDEX IF NOT EXISTS procedure_slug_redirects_new_slug_idx
    ON procedure_slug_redirects (new_slug);

INSERT INTO procedure_seo_metadata (
    procedure_id,
    meta_title,
    meta_description,
    seo_keywords,
    canonical_url,
    og_title,
    og_description,
    og_image_url,
    og_image_alt,
    image_alt,
    seo_score,
    seo_data,
    created_at,
    updated_at
)
SELECT
    p.id,
    p.seo_title,
    p.seo_description,
    p.seo_keywords,
    p.canonical_url,
    p.og_title,
    p.og_description,
    p.og_image_url,
    p.og_image_alt,
    p.image_alt,
    COALESCE(p.seo_score, 0),
    p.seo_data::jsonb,
    NOW(),
    NOW()
FROM procedures p
ON CONFLICT (procedure_id) DO UPDATE SET
    meta_title = EXCLUDED.meta_title,
    meta_description = EXCLUDED.meta_description,
    seo_keywords = EXCLUDED.seo_keywords,
    canonical_url = EXCLUDED.canonical_url,
    og_title = EXCLUDED.og_title,
    og_description = EXCLUDED.og_description,
    og_image_url = EXCLUDED.og_image_url,
    og_image_alt = EXCLUDED.og_image_alt,
    image_alt = EXCLUDED.image_alt,
    seo_score = EXCLUDED.seo_score,
    seo_data = EXCLUDED.seo_data,
    updated_at = NOW();
