-- Migration: add geographic and local_business JSON columns to page_seo_overrides
-- Idempotent: guarded by DO $$ blocks

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'page_seo_overrides' AND column_name = 'geographic'
  ) THEN
    ALTER TABLE "page_seo_overrides" ADD COLUMN "geographic" json;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'page_seo_overrides' AND column_name = 'local_business'
  ) THEN
    ALTER TABLE "page_seo_overrides" ADD COLUMN "local_business" json;
  END IF;
END $$;
