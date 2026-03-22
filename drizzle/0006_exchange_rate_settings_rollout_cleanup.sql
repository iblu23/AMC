CREATE TABLE IF NOT EXISTS "exchange_rate_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"base_currency" varchar(3) DEFAULT 'PLN' NOT NULL,
	"target_currency" varchar(3) NOT NULL,
	"margin_bps" integer DEFAULT 0 NOT NULL,
	"rounding_mode" text DEFAULT 'HALF_UP' NOT NULL,
	"rounding_increment" numeric(10, 4) DEFAULT '0.01' NOT NULL,
	"is_active" integer DEFAULT 1 NOT NULL,
	"updated_by" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
		  AND table_name = 'exchange_rate_settings'
		  AND column_name = 'base_currency'
	) THEN
		ALTER TABLE "exchange_rate_settings"
			ADD COLUMN "base_currency" varchar(3);
	END IF;

	IF NOT EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
		  AND table_name = 'exchange_rate_settings'
		  AND column_name = 'target_currency'
	) THEN
		ALTER TABLE "exchange_rate_settings"
			ADD COLUMN "target_currency" varchar(3);
	END IF;

	IF NOT EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
		  AND table_name = 'exchange_rate_settings'
		  AND column_name = 'margin_bps'
	) THEN
		ALTER TABLE "exchange_rate_settings"
			ADD COLUMN "margin_bps" integer;
	END IF;

	IF NOT EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
		  AND table_name = 'exchange_rate_settings'
		  AND column_name = 'rounding_mode'
	) THEN
		ALTER TABLE "exchange_rate_settings"
			ADD COLUMN "rounding_mode" text;
	END IF;

	IF NOT EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
		  AND table_name = 'exchange_rate_settings'
		  AND column_name = 'rounding_increment'
	) THEN
		ALTER TABLE "exchange_rate_settings"
			ADD COLUMN "rounding_increment" numeric(10, 4);
	END IF;

	IF NOT EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
		  AND table_name = 'exchange_rate_settings'
		  AND column_name = 'is_active'
	) THEN
		ALTER TABLE "exchange_rate_settings"
			ADD COLUMN "is_active" integer;
	END IF;

	IF NOT EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
		  AND table_name = 'exchange_rate_settings'
		  AND column_name = 'updated_by'
	) THEN
		ALTER TABLE "exchange_rate_settings"
			ADD COLUMN "updated_by" integer;
	END IF;

	IF NOT EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
		  AND table_name = 'exchange_rate_settings'
		  AND column_name = 'created_at'
	) THEN
		ALTER TABLE "exchange_rate_settings"
			ADD COLUMN "created_at" timestamp;
	END IF;

	IF NOT EXISTS (
		SELECT 1
		FROM information_schema.columns
		WHERE table_schema = 'public'
		  AND table_name = 'exchange_rate_settings'
		  AND column_name = 'updated_at'
	) THEN
		ALTER TABLE "exchange_rate_settings"
			ADD COLUMN "updated_at" timestamp;
	END IF;
END $$;

UPDATE "exchange_rate_settings"
SET
	"base_currency" = COALESCE("base_currency", 'PLN'),
	"margin_bps" = COALESCE("margin_bps", 0),
	"rounding_mode" = COALESCE("rounding_mode", 'HALF_UP'),
	"rounding_increment" = COALESCE("rounding_increment", '0.01'),
	"is_active" = COALESCE("is_active", 1),
	"created_at" = COALESCE("created_at", now()),
	"updated_at" = COALESCE("updated_at", now())
WHERE
	"base_currency" IS NULL
	OR "margin_bps" IS NULL
	OR "rounding_mode" IS NULL
	OR "rounding_increment" IS NULL
	OR "is_active" IS NULL
	OR "created_at" IS NULL
	OR "updated_at" IS NULL;

ALTER TABLE "exchange_rate_settings"
	ALTER COLUMN "base_currency" SET DEFAULT 'PLN',
	ALTER COLUMN "margin_bps" SET DEFAULT 0,
	ALTER COLUMN "rounding_mode" SET DEFAULT 'HALF_UP',
	ALTER COLUMN "rounding_increment" SET DEFAULT '0.01',
	ALTER COLUMN "is_active" SET DEFAULT 1,
	ALTER COLUMN "created_at" SET DEFAULT now(),
	ALTER COLUMN "updated_at" SET DEFAULT now();

ALTER TABLE "exchange_rate_settings"
	ALTER COLUMN "base_currency" SET NOT NULL,
	ALTER COLUMN "target_currency" SET NOT NULL,
	ALTER COLUMN "margin_bps" SET NOT NULL,
	ALTER COLUMN "rounding_mode" SET NOT NULL,
	ALTER COLUMN "rounding_increment" SET NOT NULL,
	ALTER COLUMN "is_active" SET NOT NULL,
	ALTER COLUMN "created_at" SET NOT NULL,
	ALTER COLUMN "updated_at" SET NOT NULL;

DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1
		FROM pg_constraint
		WHERE conname = 'exchange_rate_settings_updated_by_admin_users_id_fk'
	) THEN
		ALTER TABLE "exchange_rate_settings"
			ADD CONSTRAINT "exchange_rate_settings_updated_by_admin_users_id_fk"
			FOREIGN KEY ("updated_by") REFERENCES "public"."admin_users"("id")
			ON DELETE set null ON UPDATE no action;
	END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "exchange_rate_settings_pair_idx"
	ON "exchange_rate_settings" USING btree ("base_currency", "target_currency");

CREATE INDEX IF NOT EXISTS "exchange_rate_settings_active_idx"
	ON "exchange_rate_settings" USING btree ("is_active");