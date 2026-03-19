-- Migration: Add required and counts_toward_max columns to price_catalog_additional_costs
-- Enables auto-selection logic: required costs → minimum total; counts_toward_max → maximum total
-- Example: Local anesthesia (required), general anesthesia (optional but counts toward max)

ALTER TABLE price_catalog_additional_costs
    ADD COLUMN IF NOT EXISTS required INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS counts_toward_max INTEGER NOT NULL DEFAULT 0;
