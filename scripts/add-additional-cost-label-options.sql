-- Migration: Add price_manager_additional_cost_label_options table
-- Provides a managed dropdown of reusable additional-cost labels for the price manager,
-- following the same pattern as price_manager_category_options.

-- 1. Create the table
CREATE TABLE IF NOT EXISTS price_manager_additional_cost_label_options (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Clean up malformed rows (safety)
DELETE FROM price_manager_additional_cost_label_options
WHERE name IS NULL OR LENGTH(TRIM(name)) = 0;

-- 3. Deduplicate (keep lowest id per case-insensitive name)
WITH ranked AS (
    SELECT
        id,
        ROW_NUMBER() OVER (
            PARTITION BY LOWER(name)
            ORDER BY id ASC
        ) AS rn
    FROM price_manager_additional_cost_label_options
)
DELETE FROM price_manager_additional_cost_label_options
WHERE id IN (
    SELECT id FROM ranked WHERE rn > 1
);

-- 4. Unique index on lower(name)
CREATE UNIQUE INDEX IF NOT EXISTS price_manager_additional_cost_label_options_name_unique_idx
    ON price_manager_additional_cost_label_options (LOWER(name));

-- 5. Order index
CREATE INDEX IF NOT EXISTS price_manager_additional_cost_label_options_order_idx
    ON price_manager_additional_cost_label_options (order_index);

-- 6. Backfill from existing additional_costs JSONB in price_catalog_entries
-- Uses WHERE NOT EXISTS for compatibility (avoids ON CONFLICT with expression index)
INSERT INTO price_manager_additional_cost_label_options (name, order_index, created_at, updated_at)
SELECT DISTINCT TRIM(cost_item->>'label'), 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM price_catalog_entries,
     LATERAL jsonb_array_elements(
         CASE
             WHEN jsonb_typeof(additional_costs) = 'array' THEN additional_costs
             ELSE '[]'::jsonb
         END
     ) AS cost_item
WHERE cost_item->>'label' IS NOT NULL
  AND LENGTH(TRIM(cost_item->>'label')) > 0
  AND NOT EXISTS (
      SELECT 1 FROM price_manager_additional_cost_label_options o
      WHERE LOWER(TRIM(o.name)) = LOWER(TRIM(cost_item->>'label'))
  );

-- 7. Backfill from dedicated additional-costs table (if populated)
INSERT INTO price_manager_additional_cost_label_options (name, order_index, created_at, updated_at)
SELECT DISTINCT TRIM(pac.label), 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM price_catalog_additional_costs pac
WHERE pac.label IS NOT NULL
  AND LENGTH(TRIM(pac.label)) > 0
  AND NOT EXISTS (
      SELECT 1 FROM price_manager_additional_cost_label_options o
      WHERE LOWER(TRIM(o.name)) = LOWER(TRIM(pac.label))
  );

-- 8. Assign incremental order_index where all are zero
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM price_manager_additional_cost_label_options
        HAVING COUNT(*) > 1
           AND COUNT(DISTINCT order_index) = 1
           AND MIN(order_index) = 0
    ) THEN
        WITH ranked AS (
            SELECT
                id,
                ROW_NUMBER() OVER (ORDER BY LOWER(name) ASC, id ASC) - 1 AS next_order
            FROM price_manager_additional_cost_label_options
        )
        UPDATE price_manager_additional_cost_label_options AS t
        SET order_index = ranked.next_order,
            updated_at = CURRENT_TIMESTAMP
        FROM ranked
        WHERE t.id = ranked.id;
    END IF;
END $$;
