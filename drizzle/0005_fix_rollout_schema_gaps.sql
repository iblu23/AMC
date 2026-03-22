-- Migration: Fix rollout schema gaps for price-manager labels, procedures category FK,
-- and gallery photo filename compatibility.
-- Safe to run multiple times.

CREATE TABLE IF NOT EXISTS "price_manager_additional_cost_label_options" (
    "id" serial PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "order_index" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "price_manager_additional_cost_label_options_name_idx"
    ON "price_manager_additional_cost_label_options" USING btree ("name");
CREATE INDEX IF NOT EXISTS "price_manager_additional_cost_label_options_order_idx"
    ON "price_manager_additional_cost_label_options" USING btree ("order_index");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'procedures'
          AND column_name = 'category_id'
    ) THEN
        ALTER TABLE "procedures" ADD COLUMN "category_id" integer;
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'procedures_category_id_procedure_categories_id_fk'
    ) THEN
        ALTER TABLE "procedures"
            ADD CONSTRAINT "procedures_category_id_procedure_categories_id_fk"
            FOREIGN KEY ("category_id") REFERENCES "public"."procedure_categories"("id")
            ON DELETE set null ON UPDATE no action;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS "procedures_category_id_idx"
    ON "procedures" USING btree ("category_id");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'gallery_section_photos'
          AND column_name = 'filename'
    ) THEN
        ALTER TABLE "gallery_section_photos" ADD COLUMN "filename" text;
    ELSE
        ALTER TABLE "gallery_section_photos" ALTER COLUMN "filename" DROP NOT NULL;
    END IF;
END $$;