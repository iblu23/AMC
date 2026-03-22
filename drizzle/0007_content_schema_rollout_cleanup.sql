-- Migration: Fix remaining content schema rollout gaps for news, procedures,
-- and site settings compatibility.
-- Safe to run multiple times.

DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
		  AND table_name = 'news'
		  AND column_name = 'image_alt'
	) THEN
		ALTER TABLE "news" ADD COLUMN "image_alt" text;
	END IF;

	IF NOT EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
		  AND table_name = 'news'
		  AND column_name = 'og_image_alt'
	) THEN
		ALTER TABLE "news" ADD COLUMN "og_image_alt" text;
	END IF;
END $$;

DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
		  AND table_name = 'procedures'
		  AND column_name = 'before_after_images'
	) THEN
		ALTER TABLE "procedures" ADD COLUMN "before_after_images" json;
	END IF;
END $$;

DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
		  AND table_name = 'site_settings'
		  AND column_name = 'key'
	) THEN
		ALTER TABLE "site_settings" ADD COLUMN "key" varchar(255);
	END IF;

	IF NOT EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
		  AND table_name = 'site_settings'
		  AND column_name = 'value'
	) THEN
		ALTER TABLE "site_settings" ADD COLUMN "value" text;
	END IF;

	IF NOT EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
		  AND table_name = 'site_settings'
		  AND column_name = 'created_at'
	) THEN
		ALTER TABLE "site_settings" ADD COLUMN "created_at" timestamp;
	END IF;

	IF NOT EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
		  AND table_name = 'site_settings'
		  AND column_name = 'updated_at'
	) THEN
		ALTER TABLE "site_settings" ADD COLUMN "updated_at" timestamp;
	END IF;
END $$;

UPDATE "site_settings"
SET "key" = 'legacy_setting_' || "id"
WHERE "key" IS NULL OR btrim("key") = '';

UPDATE "site_settings"
SET
	"created_at" = COALESCE("created_at", now()),
	"updated_at" = COALESCE("updated_at", now())
WHERE "created_at" IS NULL OR "updated_at" IS NULL;

ALTER TABLE "site_settings"
	ALTER COLUMN "key" SET NOT NULL,
	ALTER COLUMN "created_at" SET NOT NULL,
	ALTER COLUMN "updated_at" SET NOT NULL,
	ALTER COLUMN "created_at" SET DEFAULT now(),
	ALTER COLUMN "updated_at" SET DEFAULT now();

CREATE UNIQUE INDEX IF NOT EXISTS "site_settings_key_idx"
	ON "site_settings" USING btree ("key");
