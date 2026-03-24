-- Migration: Add missing columns that Drizzle schema expects but production DB lacks.
-- Root cause of production 500 errors on /api/news, /api/gallery-sections,
-- /api/patients endpoints.
-- Safe to run multiple times (idempotent).

-- ── news: seo_metadata, headings ────────────────────────────────────────────
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'news'
          AND column_name = 'seo_metadata'
    ) THEN
        ALTER TABLE "news" ADD COLUMN "seo_metadata" json;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'news'
          AND column_name = 'headings'
    ) THEN
        ALTER TABLE "news" ADD COLUMN "headings" json;
    END IF;
END $$;

-- ── gallery_section_photos: thumbnail_url, caption ──────────────────────────
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'gallery_section_photos'
          AND column_name = 'thumbnail_url'
    ) THEN
        ALTER TABLE "gallery_section_photos" ADD COLUMN "thumbnail_url" text;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'gallery_section_photos'
          AND column_name = 'caption'
    ) THEN
        ALTER TABLE "gallery_section_photos" ADD COLUMN "caption" text;
    END IF;
END $$;

-- ── patients: GDPR soft-delete and retention columns ────────────────────────
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'patients'
          AND column_name = 'is_deleted'
    ) THEN
        ALTER TABLE "patients" ADD COLUMN "is_deleted" integer NOT NULL DEFAULT 0;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'patients'
          AND column_name = 'deleted_at'
    ) THEN
        ALTER TABLE "patients" ADD COLUMN "deleted_at" timestamp;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'patients'
          AND column_name = 'retention_until'
    ) THEN
        ALTER TABLE "patients" ADD COLUMN "retention_until" timestamp;
    END IF;
END $$;

-- ── patients: indexes for new GDPR columns ──────────────────────────────────
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename = 'patients'
          AND indexname = 'patients_is_deleted_idx'
    ) THEN
        CREATE INDEX "patients_is_deleted_idx" ON "patients" ("is_deleted");
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename = 'patients'
          AND indexname = 'patients_retention_until_idx'
    ) THEN
        CREATE INDEX "patients_retention_until_idx" ON "patients" ("retention_until");
    END IF;
END $$;

-- ── admin_users: email verification and updated_at ──────────────────────────
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'admin_users'
          AND column_name = 'is_email_verified'
    ) THEN
        ALTER TABLE "admin_users" ADD COLUMN "is_email_verified" integer NOT NULL DEFAULT 0;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'admin_users'
          AND column_name = 'email_verified_at'
    ) THEN
        ALTER TABLE "admin_users" ADD COLUMN "email_verified_at" timestamp;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'admin_users'
          AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE "admin_users" ADD COLUMN "updated_at" timestamp DEFAULT now() NOT NULL;
    END IF;
END $$;

-- ── price_catalog_doctor_overrides: range pricing columns ────────────────────
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'price_catalog_doctor_overrides'
          AND column_name = 'price_mode'
    ) THEN
        ALTER TABLE "price_catalog_doctor_overrides" ADD COLUMN "price_mode" text DEFAULT 'exact';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'price_catalog_doctor_overrides'
          AND column_name = 'price_range_min'
    ) THEN
        ALTER TABLE "price_catalog_doctor_overrides" ADD COLUMN "price_range_min" numeric(10, 2);
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'price_catalog_doctor_overrides'
          AND column_name = 'price_range_max'
    ) THEN
        ALTER TABLE "price_catalog_doctor_overrides" ADD COLUMN "price_range_max" numeric(10, 2);
    END IF;
END $$;

-- ── password_history table ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "password_history" (
    "id" serial PRIMARY KEY NOT NULL,
    "admin_user_id" integer NOT NULL REFERENCES "admin_users" ("id") ON DELETE CASCADE,
    "password_hash" text NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND tablename = 'password_history'
          AND indexname = 'password_history_user_idx'
    ) THEN
        CREATE INDEX "password_history_user_idx" ON "password_history" ("admin_user_id", "created_at");
    END IF;
END $$;
