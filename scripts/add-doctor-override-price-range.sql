-- Add price_mode, price_range_min, price_range_max to price_catalog_doctor_overrides
-- This allows doctor price overrides to be set as a range (e.g. 5000–8000 PLN)
-- in addition to exact values. Mirrors the pattern in price_catalog_entries.

ALTER TABLE price_catalog_doctor_overrides
  ADD COLUMN IF NOT EXISTS price_mode TEXT DEFAULT 'exact',
  ADD COLUMN IF NOT EXISTS price_range_min DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS price_range_max DECIMAL(10, 2);
