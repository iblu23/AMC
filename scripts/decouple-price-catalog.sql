-- ============================================================================
-- MIGRATION: Decouple price_catalog_entries from procedures
-- Date: 2026-06-XX
-- Purpose: Make price catalog entries self-contained with their own name,
--          slug, category, etc. Remove hard FK constraint, keep optional
--          backward-reference for legacy compatibility.
-- ============================================================================
-- This migration is IDEMPOTENT — safe to run multiple times.
-- ============================================================================

BEGIN;

-- ─── Step 1: Add self-contained columns to price_catalog_entries ────────────
-- These columns store display data that was previously read via JOIN to procedures.

ALTER TABLE price_catalog_entries
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS subcategory text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS duration text,
  ADD COLUMN IF NOT EXISTS duration_minutes integer,
  ADD COLUMN IF NOT EXISTS image_url text;

-- ─── Step 2: Backfill from procedures where columns are empty ───────────────
-- Copy name/slug/category/subcategory/description/duration from linked procedures.

UPDATE price_catalog_entries pce
SET
  name = COALESCE(pce.name, p.name),
  slug = COALESCE(pce.slug, p.slug),
  category = COALESCE(pce.category, p.category),
  subcategory = COALESCE(pce.subcategory, p.subcategory),
  description = COALESCE(pce.description, p.description),
  duration = COALESCE(pce.duration, p.duration),
  duration_minutes = COALESCE(pce.duration_minutes, p.duration_minutes),
  image_url = COALESCE(pce.image_url, p.image_url)
FROM procedures p
WHERE pce.procedure_id = p.id
  AND pce.name IS NULL;

-- For any remaining rows without a name, set a placeholder
UPDATE price_catalog_entries
SET name = 'Unnamed Entry #' || id
WHERE name IS NULL;

-- ─── Step 3: Make name NOT NULL ─────────────────────────────────────────────
-- Now that all rows have a name, enforce the constraint.

ALTER TABLE price_catalog_entries
  ALTER COLUMN name SET NOT NULL;

-- ─── Step 4: Make procedure_id nullable (remove NOT NULL if present) ────────
-- This allows standalone price entries without a linked procedure.

ALTER TABLE price_catalog_entries
  ALTER COLUMN procedure_id DROP NOT NULL;

-- ─── Step 5: Change FK from CASCADE to SET NULL ─────────────────────────────
-- Dropping a procedure should NOT delete price catalog entries.

-- Drop old FK constraint (name may vary — try common patterns)
DO $$
BEGIN
  -- Try the Drizzle-generated FK name
  ALTER TABLE price_catalog_entries
    DROP CONSTRAINT IF EXISTS price_catalog_entries_procedure_id_procedures_id_fk;
  -- Try generic name
  ALTER TABLE price_catalog_entries
    DROP CONSTRAINT IF EXISTS price_catalog_entries_procedure_id_fkey;
  -- Re-create with SET NULL
  ALTER TABLE price_catalog_entries
    ADD CONSTRAINT price_catalog_entries_procedure_id_procedures_id_fk
    FOREIGN KEY (procedure_id) REFERENCES procedures(id) ON DELETE SET NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'FK constraint update skipped: %', SQLERRM;
END $$;

-- ─── Step 6: Drop old unique index on procedure_id ──────────────────────────
-- Was enforcing 1:1 relationship, now we want optional many:1 or none.

DROP INDEX IF EXISTS price_catalog_entries_unique_procedure_idx;

-- ─── Step 7: Add new indexes for self-contained columns ─────────────────────

CREATE INDEX IF NOT EXISTS price_catalog_entries_name_idx
  ON price_catalog_entries (name);

CREATE INDEX IF NOT EXISTS price_catalog_entries_slug_idx
  ON price_catalog_entries (slug);

CREATE INDEX IF NOT EXISTS price_catalog_entries_category_idx
  ON price_catalog_entries (category);

-- ─── Step 8: Update price_catalog_doctor_overrides ──────────────────────────
-- Add name column and make procedure_id nullable.

ALTER TABLE price_catalog_doctor_overrides
  ADD COLUMN IF NOT EXISTS name text;

ALTER TABLE price_catalog_doctor_overrides
  ALTER COLUMN procedure_id DROP NOT NULL;

-- Drop old unique index on (staff_id, procedure_id) if exists
DROP INDEX IF EXISTS price_catalog_doctor_overrides_unique_staff_procedure_idx;

-- Change FK from CASCADE to SET NULL on procedure_id
DO $$
BEGIN
  ALTER TABLE price_catalog_doctor_overrides
    DROP CONSTRAINT IF EXISTS price_catalog_doctor_overrides_procedure_id_procedures_id_fk;
  ALTER TABLE price_catalog_doctor_overrides
    DROP CONSTRAINT IF EXISTS price_catalog_doctor_overrides_procedure_id_fkey;
  ALTER TABLE price_catalog_doctor_overrides
    ADD CONSTRAINT price_catalog_doctor_overrides_procedure_id_procedures_id_fk
    FOREIGN KEY (procedure_id) REFERENCES procedures(id) ON DELETE SET NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Doctor overrides FK update skipped: %', SQLERRM;
END $$;

-- Ensure unique constraint on (staff_id, price_catalog_entry_id) exists
CREATE UNIQUE INDEX IF NOT EXISTS price_catalog_doctor_overrides_staff_entry_unique_idx
  ON price_catalog_doctor_overrides (staff_id, price_catalog_entry_id);

COMMIT;

-- ============================================================================
-- VERIFICATION QUERIES (run after migration)
-- ============================================================================
-- Check for entries without names:
--   SELECT id, procedure_id FROM price_catalog_entries WHERE name IS NULL;
--
-- Check procedure_id is nullable:
--   SELECT column_name, is_nullable FROM information_schema.columns
--   WHERE table_name = 'price_catalog_entries' AND column_name = 'procedure_id';
--
-- Count standalone entries (no linked procedure):
--   SELECT COUNT(*) FROM price_catalog_entries WHERE procedure_id IS NULL;
-- ============================================================================
