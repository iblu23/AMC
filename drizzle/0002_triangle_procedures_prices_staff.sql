-- Migration: Triangle relationship between procedures, price catalog entries, and staff
-- Adds shared categoryId FK to both procedures and priceCatalogEntries
-- Adds priceCatalogEntryStaff junction table for direct staff ↔ price catalog link

-- 1. Add categoryId to procedures (nullable for backward compatibility)
ALTER TABLE procedures ADD COLUMN IF NOT EXISTS category_id integer
    REFERENCES procedure_categories(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS procedures_category_id_idx ON procedures(category_id);

-- 2. Add categoryId to price_catalog_entries (nullable for backward compatibility)
ALTER TABLE price_catalog_entries ADD COLUMN IF NOT EXISTS category_id integer
    REFERENCES procedure_categories(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS price_catalog_entries_category_id_idx ON price_catalog_entries(category_id);

-- 3. Create price_catalog_entry_staff junction table
CREATE TABLE IF NOT EXISTS price_catalog_entry_staff (
    id serial PRIMARY KEY,
    price_catalog_entry_id integer NOT NULL REFERENCES price_catalog_entries(id) ON DELETE CASCADE,
    staff_id integer NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    created_at timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS pce_staff_entry_idx ON price_catalog_entry_staff(price_catalog_entry_id);
CREATE INDEX IF NOT EXISTS pce_staff_staff_idx ON price_catalog_entry_staff(staff_id);
CREATE UNIQUE INDEX IF NOT EXISTS pce_staff_unique_idx ON price_catalog_entry_staff(price_catalog_entry_id, staff_id);

-- 4. Backfill categoryId on procedures from existing text category → procedureCategories.name match
UPDATE procedures p
SET category_id = pc.id
FROM procedure_categories pc
WHERE LOWER(p.category) = LOWER(pc.name)
  AND p.category_id IS NULL
  AND p.category IS NOT NULL;

-- 5. Backfill categoryId on price_catalog_entries from existing text category → procedureCategories.name match
UPDATE price_catalog_entries pce
SET category_id = pc.id
FROM procedure_categories pc
WHERE LOWER(pce.category) = LOWER(pc.name)
  AND pce.category_id IS NULL
  AND pce.category IS NOT NULL;

-- 6. For linked price catalog entries, inherit categoryId from their procedure if still NULL
UPDATE price_catalog_entries pce
SET category_id = p.category_id
FROM procedures p
WHERE pce.procedure_id = p.id
  AND pce.category_id IS NULL
  AND p.category_id IS NOT NULL;

-- 7. Backfill price_catalog_entry_staff from staffProcedures + priceCatalogEntries link
INSERT INTO price_catalog_entry_staff (price_catalog_entry_id, staff_id)
SELECT DISTINCT pce.id, sp.staff_id
FROM staff_procedures sp
INNER JOIN price_catalog_entries pce ON pce.procedure_id = sp.procedure_id
WHERE pce.procedure_id IS NOT NULL
ON CONFLICT DO NOTHING;
