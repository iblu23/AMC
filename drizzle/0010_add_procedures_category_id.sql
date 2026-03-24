-- Migration: Ensure procedures.category_id column exists.
-- This column was added in 0002 but may be missing if that migration
-- was not applied to production. Safe to run multiple times (idempotent).

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'procedures'
          AND column_name = 'category_id'
    ) THEN
        ALTER TABLE "procedures" ADD COLUMN "category_id" integer
            REFERENCES "procedure_categories" ("id") ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS "procedures_category_id_idx" ON "procedures" ("category_id");
    END IF;
END $$;
