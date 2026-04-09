-- Price Manager subcategory normalization
-- 1) Create persistent subcategory options table
-- 2) Add FK column to price_catalog_entries
-- 3) Backfill existing free-text subcategory values

CREATE TABLE IF NOT EXISTS "price_manager_subcategory_options" (
    "id" serial PRIMARY KEY,
    "name" text NOT NULL,
    "slug" text NOT NULL,
    "description" text,
    "order_index" integer NOT NULL DEFAULT 0,
    "is_visible" integer NOT NULL DEFAULT 1,
    "is_deleted" integer NOT NULL DEFAULT 0,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "price_manager_subcategory_options_slug_unique_idx"
    ON "price_manager_subcategory_options" ("slug");
CREATE INDEX IF NOT EXISTS "price_manager_subcategory_options_name_idx"
    ON "price_manager_subcategory_options" ("name");
CREATE INDEX IF NOT EXISTS "price_manager_subcategory_options_order_idx"
    ON "price_manager_subcategory_options" ("order_index");
CREATE INDEX IF NOT EXISTS "price_manager_subcategory_options_visible_idx"
    ON "price_manager_subcategory_options" ("is_visible");
CREATE UNIQUE INDEX IF NOT EXISTS "price_manager_subcategory_options_name_ci_unique_idx"
    ON "price_manager_subcategory_options" (LOWER("name"))
    WHERE "is_deleted" = 0;

ALTER TABLE "price_catalog_entries"
    ADD COLUMN IF NOT EXISTS "subcategory_id" integer;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.table_constraints
        WHERE table_name = 'price_catalog_entries'
          AND constraint_name = 'price_catalog_entries_subcategory_id_fk'
    ) THEN
        ALTER TABLE "price_catalog_entries"
            ADD CONSTRAINT "price_catalog_entries_subcategory_id_fk"
            FOREIGN KEY ("subcategory_id")
            REFERENCES "price_manager_subcategory_options" ("id")
            ON DELETE SET NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS "price_catalog_entries_subcategory_id_idx"
    ON "price_catalog_entries" ("subcategory_id");
CREATE INDEX IF NOT EXISTS "price_catalog_entries_subcategory_idx"
    ON "price_catalog_entries" ("subcategory");

WITH distinct_subcategories AS (
    SELECT DISTINCT TRIM("subcategory") AS "name"
    FROM "price_catalog_entries"
    WHERE "subcategory" IS NOT NULL
      AND TRIM("subcategory") <> ''
),
prepared AS (
    SELECT
        "name",
        LOWER(REGEXP_REPLACE("name", '[^a-zA-Z0-9]+', '-', 'g')) AS "base_slug",
        ROW_NUMBER() OVER (ORDER BY LOWER("name"), "name") - 1 AS "rn"
    FROM distinct_subcategories
)
INSERT INTO "price_manager_subcategory_options" (
    "name",
    "slug",
    "order_index",
    "is_visible",
    "is_deleted",
    "created_at",
    "updated_at"
)
SELECT
    p."name",
    CASE
        WHEN p."base_slug" = '' THEN CONCAT('subcategory-', p."rn" + 1)
        ELSE p."base_slug"
    END AS "slug",
    p."rn" AS "order_index",
    1,
    0,
    now(),
    now()
FROM prepared p
ON CONFLICT ("slug") DO NOTHING;

UPDATE "price_catalog_entries" pce
SET "subcategory_id" = pms."id"
FROM "price_manager_subcategory_options" pms
WHERE pce."subcategory_id" IS NULL
  AND pce."subcategory" IS NOT NULL
  AND TRIM(pce."subcategory") <> ''
  AND LOWER(TRIM(pce."subcategory")) = LOWER(pms."name");
