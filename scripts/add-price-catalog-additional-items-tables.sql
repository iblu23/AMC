-- Creates dedicated tables for price catalog additional fields and costs
-- and backfills existing JSONB data into row-based storage.

BEGIN;

CREATE TABLE IF NOT EXISTS price_catalog_additional_fields (
    id SERIAL PRIMARY KEY,
    price_catalog_entry_id INTEGER NOT NULL REFERENCES price_catalog_entries(id) ON DELETE CASCADE,
    field_key TEXT NOT NULL,
    field_value TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS price_catalog_additional_fields_entry_idx
    ON price_catalog_additional_fields (price_catalog_entry_id);

CREATE UNIQUE INDEX IF NOT EXISTS price_catalog_additional_fields_entry_key_unique_idx
    ON price_catalog_additional_fields (price_catalog_entry_id, field_key);

CREATE TABLE IF NOT EXISTS price_catalog_additional_costs (
    id SERIAL PRIMARY KEY,
    price_catalog_entry_id INTEGER NOT NULL REFERENCES price_catalog_entries(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS price_catalog_additional_costs_entry_idx
    ON price_catalog_additional_costs (price_catalog_entry_id);

-- Backfill additional_fields JSONB object into dedicated rows.
INSERT INTO price_catalog_additional_fields (
    price_catalog_entry_id,
    field_key,
    field_value,
    sort_order,
    created_at,
    updated_at
)
SELECT
    pce.id,
    jf.key,
    jf.value,
    ROW_NUMBER() OVER (PARTITION BY pce.id ORDER BY jf.key) - 1,
    NOW(),
    NOW()
FROM price_catalog_entries pce
CROSS JOIN LATERAL jsonb_each_text(
    CASE
        WHEN jsonb_typeof(pce.additional_fields) = 'object' THEN pce.additional_fields
        ELSE '{}'::jsonb
    END
) AS jf(key, value)
ON CONFLICT (price_catalog_entry_id, field_key) DO NOTHING;

-- Backfill additional_costs JSONB array into dedicated rows only when entry has no rows yet.
INSERT INTO price_catalog_additional_costs (
    price_catalog_entry_id,
    label,
    amount,
    sort_order,
    created_at,
    updated_at
)
SELECT
    pce.id,
    elem->>'label',
    COALESCE(NULLIF(elem->>'amount', '')::numeric, 0),
    elem_ord - 1,
    NOW(),
    NOW()
FROM price_catalog_entries pce
CROSS JOIN LATERAL jsonb_array_elements(
    CASE
        WHEN jsonb_typeof(pce.additional_costs) = 'array' THEN pce.additional_costs
        ELSE '[]'::jsonb
    END
) WITH ORDINALITY AS je(elem, elem_ord)
WHERE COALESCE(elem->>'label', '') <> ''
  AND NOT EXISTS (
    SELECT 1
    FROM price_catalog_additional_costs existing
    WHERE existing.price_catalog_entry_id = pce.id
  );

COMMIT;
