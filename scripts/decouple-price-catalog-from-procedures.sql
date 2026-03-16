-- Migration: Decouple price_catalog_entries from procedures
-- This migration makes price_catalog_entries a fully self-contained table
-- by adding its own name, category, description, slug, etc. columns.
-- After backfilling data from procedures, procedure_id becomes optional.
--
-- IDEMPOTENT: Safe to run multiple times.
-- BACKWARD COMPATIBLE: Existing queries still work during transition.

BEGIN;

-- ─── Step 1: Add self-contained columns to price_catalog_entries ─────────────

ALTER TABLE price_catalog_entries
    ADD COLUMN IF NOT EXISTS name TEXT,
    ADD COLUMN IF NOT EXISTS slug TEXT,
    ADD COLUMN IF NOT EXISTS category TEXT,
    ADD COLUMN IF NOT EXISTS subcategory TEXT,
    ADD COLUMN IF NOT EXISTS description TEXT,
    ADD COLUMN IF NOT EXISTS duration TEXT,
    ADD COLUMN IF NOT EXISTS duration_minutes INTEGER,
    ADD COLUMN IF NOT EXISTS image_url TEXT;

-- ─── Step 2: Backfill data from procedures ─────────────

UPDATE price_catalog_entries AS pce
SET name = p.name,
    slug = p.slug,
    category = p.category,
    subcategory = p.subcategory,
    description = p.description,
    duration = p.duration,
    duration_minutes = p.duration_minutes,
    image_url = p.image_url
FROM procedures p
WHERE pce.procedure_id = p.id
  AND pce.name IS NULL;

-- ─── Step 3: Set defaults for any NULL names (safety net) ─────────────

UPDATE price_catalog_entries
SET name = 'Unnamed entry #' || id
WHERE name IS NULL;

-- ─── Step 4: Make name NOT NULL ─────────────

ALTER TABLE price_catalog_entries
    ALTER COLUMN name SET NOT NULL;

-- ─── Step 5: Make procedure_id nullable ─────────────
-- Drop the unique index on procedure_id first (it enforced 1:1 with procedures)

DROP INDEX IF EXISTS price_catalog_entries_procedure_unique_idx;

ALTER TABLE price_catalog_entries
    ALTER COLUMN procedure_id DROP NOT NULL;

-- Re-create as a non-unique index for optional lookups
CREATE INDEX IF NOT EXISTS price_catalog_entries_procedure_idx
    ON price_catalog_entries (procedure_id)
    WHERE procedure_id IS NOT NULL;

-- ─── Step 6: Add indexes for the new self-contained columns ─────────────

CREATE INDEX IF NOT EXISTS price_catalog_entries_name_idx
    ON price_catalog_entries (name);

CREATE INDEX IF NOT EXISTS price_catalog_entries_slug_idx
    ON price_catalog_entries (slug);

CREATE INDEX IF NOT EXISTS price_catalog_entries_category_idx
    ON price_catalog_entries (category);

-- ─── Step 7: Add self-contained columns to price_catalog_doctor_overrides ─────────────
-- Add name column for display and make procedure_id nullable

ALTER TABLE price_catalog_doctor_overrides
    ADD COLUMN IF NOT EXISTS name TEXT;

-- Backfill name from procedures
UPDATE price_catalog_doctor_overrides AS pcdo
SET name = p.name
FROM procedures p
WHERE pcdo.procedure_id = p.id
  AND pcdo.name IS NULL;

-- Make procedure_id nullable on doctor overrides
ALTER TABLE price_catalog_doctor_overrides
    ALTER COLUMN procedure_id DROP NOT NULL;

COMMIT;
