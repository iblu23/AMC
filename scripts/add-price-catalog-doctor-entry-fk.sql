ALTER TABLE price_catalog_doctor_overrides
ADD COLUMN IF NOT EXISTS price_catalog_entry_id INTEGER;

UPDATE price_catalog_doctor_overrides pcdo
SET price_catalog_entry_id = pce.id
FROM price_catalog_entries pce
WHERE pcdo.procedure_id = pce.procedure_id
  AND pcdo.price_catalog_entry_id IS NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'price_catalog_doctor_overrides_entry_fk'
    ) THEN
        ALTER TABLE price_catalog_doctor_overrides
        ADD CONSTRAINT price_catalog_doctor_overrides_entry_fk
        FOREIGN KEY (price_catalog_entry_id)
        REFERENCES price_catalog_entries(id)
        ON DELETE CASCADE;
    END IF;
END $$;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'price_catalog_doctor_overrides'
          AND column_name = 'price_catalog_entry_id'
          AND is_nullable = 'YES'
    )
    AND NOT EXISTS (
        SELECT 1
        FROM price_catalog_doctor_overrides
        WHERE price_catalog_entry_id IS NULL
    ) THEN
        ALTER TABLE price_catalog_doctor_overrides
        ALTER COLUMN price_catalog_entry_id SET NOT NULL;
    END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS price_catalog_doctor_overrides_staff_entry_unique_idx
    ON price_catalog_doctor_overrides (staff_id, price_catalog_entry_id);

CREATE INDEX IF NOT EXISTS price_catalog_doctor_overrides_entry_idx
    ON price_catalog_doctor_overrides (price_catalog_entry_id);