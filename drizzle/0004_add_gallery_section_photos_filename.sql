-- Migration: Add missing filename column to gallery_section_photos
-- The Drizzle schema defines a nullable `filename` column on
-- gallery_section_photos, but the 0000 migration omitted it.
-- This migration is idempotent and safe to re-run.

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'gallery_section_photos' AND column_name = 'filename'
    ) THEN
        ALTER TABLE "gallery_section_photos" ADD COLUMN "filename" text;
    ELSE
        -- Ensure nullable to match Drizzle schema
        ALTER TABLE "gallery_section_photos" ALTER COLUMN "filename" DROP NOT NULL;
    END IF;
END $$;
