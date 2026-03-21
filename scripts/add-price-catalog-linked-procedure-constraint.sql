-- Ensure only one active database row is canonically linked to a given procedure.
-- Standalone price-list entries continue to use NULL procedure_id.

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM (
            SELECT procedure_id
            FROM price_catalog_entries
            WHERE procedure_id IS NOT NULL
            GROUP BY procedure_id
            HAVING COUNT(*) > 1
        ) duplicates
    ) THEN
        RAISE EXCEPTION 'Cannot add unique linked-procedure constraint: duplicate price_catalog_entries.procedure_id values exist';
    END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS price_catalog_entries_unique_procedure_idx
    ON price_catalog_entries (procedure_id)
    WHERE procedure_id IS NOT NULL;