-- Migration: Create price_manager_*_options tables if they do not exist.
-- These tables store managed dropdown options for the Price Manager admin UI.
-- Safe to run multiple times (idempotent).

-- ── price_manager_category_options ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "price_manager_category_options" (
    "id" serial PRIMARY KEY,
    "name" text NOT NULL,
    "order_index" integer NOT NULL DEFAULT 0,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "price_manager_category_options_name_idx"
    ON "price_manager_category_options" ("name");
CREATE INDEX IF NOT EXISTS "price_manager_category_options_order_idx"
    ON "price_manager_category_options" ("order_index");

-- ── price_manager_procedure_name_options ────────────────────────────────────
CREATE TABLE IF NOT EXISTS "price_manager_procedure_name_options" (
    "id" serial PRIMARY KEY,
    "name" text NOT NULL,
    "procedure_id" integer REFERENCES "procedures" ("id") ON DELETE CASCADE,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "price_manager_procedure_name_options_name_proc_unique_idx"
    ON "price_manager_procedure_name_options" ("name", "procedure_id");
CREATE INDEX IF NOT EXISTS "price_manager_procedure_name_options_procedure_idx"
    ON "price_manager_procedure_name_options" ("procedure_id");

-- ── price_manager_additional_cost_label_options ─────────────────────────────
CREATE TABLE IF NOT EXISTS "price_manager_additional_cost_label_options" (
    "id" serial PRIMARY KEY,
    "name" text NOT NULL,
    "order_index" integer NOT NULL DEFAULT 0,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "price_manager_additional_cost_label_options_name_idx"
    ON "price_manager_additional_cost_label_options" ("name");
CREATE INDEX IF NOT EXISTS "price_manager_additional_cost_label_options_order_idx"
    ON "price_manager_additional_cost_label_options" ("order_index");

-- ── Seed price_manager_category_options from procedure_categories ───────────
-- If the category options table is empty, populate it from procedure_categories
-- so the price manager shares the same categories as the procedures manager.
INSERT INTO "price_manager_category_options" ("name", "order_index", "created_at", "updated_at")
SELECT pc."name", pc."order_index", pc."created_at", pc."updated_at"
FROM "procedure_categories" pc
WHERE pc."is_active" = 1
  AND NOT EXISTS (
      SELECT 1 FROM "price_manager_category_options" pmc
      WHERE LOWER(pmc."name") = LOWER(pc."name")
  )
ORDER BY pc."order_index" ASC;

-- ── Seed price_manager_procedure_name_options from procedures ───────────────
-- If procedure name options table is empty, populate from active procedures
-- so the price manager shares the same procedure names.
INSERT INTO "price_manager_procedure_name_options" ("name", "procedure_id", "created_at", "updated_at")
SELECT p."name", p."id", p."created_at", p."updated_at"
FROM "procedures" p
WHERE p."is_archived" = 0
  AND NOT EXISTS (
      SELECT 1 FROM "price_manager_procedure_name_options" pmn
      WHERE LOWER(pmn."name") = LOWER(p."name")
  )
ORDER BY p."id" ASC;
