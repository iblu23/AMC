-- Migration: support range amounts for price_catalog_additional_costs
-- Adds amount_mode, amount_min, amount_max and backfills data from JSONB additional_costs.

BEGIN;

ALTER TABLE price_catalog_additional_costs
    ADD COLUMN IF NOT EXISTS amount_mode TEXT,
    ADD COLUMN IF NOT EXISTS amount_min DECIMAL(10, 2),
    ADD COLUMN IF NOT EXISTS amount_max DECIMAL(10, 2);

UPDATE price_catalog_additional_costs
SET amount_mode = COALESCE(NULLIF(amount_mode, ''), 'exact')
WHERE amount_mode IS NULL OR amount_mode = '';

ALTER TABLE price_catalog_additional_costs
    ALTER COLUMN amount_mode SET DEFAULT 'exact';

ALTER TABLE price_catalog_additional_costs
    ALTER COLUMN amount_mode SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'price_catalog_additional_costs_amount_mode_check'
    ) THEN
        ALTER TABLE price_catalog_additional_costs
            ADD CONSTRAINT price_catalog_additional_costs_amount_mode_check
            CHECK (amount_mode IN ('exact', 'range'));
    END IF;
END $$;

WITH expanded_json_costs AS (
    SELECT
        pce.id AS price_catalog_entry_id,
        (elem_ord - 1) AS sort_order,
        CASE
            WHEN LOWER(COALESCE(elem->>'amountMode', '')) = 'range'
                 OR elem ? 'amountMin'
                 OR elem ? 'amountMax'
            THEN 'range'
            ELSE 'exact'
        END AS amount_mode,
        NULLIF(elem->>'amountMin', '')::numeric AS amount_min,
        NULLIF(elem->>'amountMax', '')::numeric AS amount_max
    FROM price_catalog_entries pce
    CROSS JOIN LATERAL jsonb_array_elements(
        CASE
            WHEN jsonb_typeof(pce.additional_costs) = 'array' THEN pce.additional_costs
            ELSE '[]'::jsonb
        END
    ) WITH ORDINALITY AS je(elem, elem_ord)
)
UPDATE price_catalog_additional_costs pac
SET
    amount_mode = COALESCE(expanded_json_costs.amount_mode, pac.amount_mode, 'exact'),
    amount_min = COALESCE(expanded_json_costs.amount_min, pac.amount_min),
    amount_max = COALESCE(expanded_json_costs.amount_max, pac.amount_max)
FROM expanded_json_costs
WHERE pac.price_catalog_entry_id = expanded_json_costs.price_catalog_entry_id
  AND pac.sort_order = expanded_json_costs.sort_order;

UPDATE price_catalog_additional_costs
SET amount_min = amount
WHERE amount_mode = 'range' AND amount_min IS NULL;

UPDATE price_catalog_additional_costs
SET amount_max = amount_min
WHERE amount_mode = 'range' AND amount_max IS NULL;

UPDATE price_catalog_additional_costs
SET amount = amount_min
WHERE amount_mode = 'range' AND amount_min IS NOT NULL;

COMMIT;