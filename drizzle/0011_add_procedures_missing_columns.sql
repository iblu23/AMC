-- Migration: Add missing procedures columns that Drizzle schema expects
-- but production DB lacks. These are legacy optional columns.
-- Safe to run multiple times (idempotent).

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'procedures'
          AND column_name = 'duration'
    ) THEN
        ALTER TABLE "procedures" ADD COLUMN "duration" text;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'procedures'
          AND column_name = 'recovery_time'
    ) THEN
        ALTER TABLE "procedures" ADD COLUMN "recovery_time" text;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'procedures'
          AND column_name = 'results'
    ) THEN
        ALTER TABLE "procedures" ADD COLUMN "results" text;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'procedures'
          AND column_name = 'price_range'
    ) THEN
        ALTER TABLE "procedures" ADD COLUMN "price_range" text;
    END IF;
END $$;
