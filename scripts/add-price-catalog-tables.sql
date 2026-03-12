CREATE TABLE IF NOT EXISTS price_catalog_entries (
    id SERIAL PRIMARY KEY,
    procedure_id INTEGER NOT NULL REFERENCES procedures(id) ON DELETE CASCADE,
    price DECIMAL(10, 2),
    price_text TEXT,
    pricing_config JSONB,
    is_active INTEGER NOT NULL DEFAULT 1,
    is_archived INTEGER NOT NULL DEFAULT 0,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS price_catalog_entries_procedure_unique_idx
    ON price_catalog_entries (procedure_id);

CREATE INDEX IF NOT EXISTS price_catalog_entries_active_idx
    ON price_catalog_entries (is_active);

CREATE INDEX IF NOT EXISTS price_catalog_entries_archived_idx
    ON price_catalog_entries (is_archived);

CREATE INDEX IF NOT EXISTS price_catalog_entries_display_order_idx
    ON price_catalog_entries (display_order);

CREATE TABLE IF NOT EXISTS price_catalog_doctor_overrides (
    id SERIAL PRIMARY KEY,
    procedure_id INTEGER NOT NULL REFERENCES procedures(id) ON DELETE CASCADE,
    staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    price DECIMAL(10, 2) NOT NULL,
    price_text TEXT,
    pricing_config JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS price_catalog_doctor_overrides_unique_idx
    ON price_catalog_doctor_overrides (staff_id, procedure_id);

CREATE INDEX IF NOT EXISTS price_catalog_doctor_overrides_procedure_idx
    ON price_catalog_doctor_overrides (procedure_id);

CREATE INDEX IF NOT EXISTS price_catalog_doctor_overrides_staff_idx
    ON price_catalog_doctor_overrides (staff_id);

INSERT INTO price_catalog_entries (
    procedure_id,
    price,
    price_text,
    pricing_config,
    is_active,
    is_archived,
    display_order,
    created_at,
    updated_at
)
SELECT
    p.id,
    p.price,
    p.price_text,
    p.pricing_config,
    p.is_active,
    COALESCE(p.is_archived, 0),
    COALESCE(p.order_index, 0),
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM procedures p
LEFT JOIN price_catalog_entries pce ON pce.procedure_id = p.id
WHERE pce.procedure_id IS NULL;

UPDATE price_catalog_entries AS pce
SET price = p.price,
    price_text = p.price_text,
    pricing_config = p.pricing_config,
    is_active = p.is_active,
    is_archived = COALESCE(p.is_archived, 0),
    display_order = COALESCE(p.order_index, 0),
    updated_at = CURRENT_TIMESTAMP
FROM procedures p
WHERE pce.procedure_id = p.id
  AND (
      pce.price IS DISTINCT FROM p.price
      OR pce.price_text IS DISTINCT FROM p.price_text
      OR pce.pricing_config IS DISTINCT FROM p.pricing_config
      OR pce.is_active IS DISTINCT FROM p.is_active
      OR pce.is_archived IS DISTINCT FROM COALESCE(p.is_archived, 0)
      OR pce.display_order IS DISTINCT FROM COALESCE(p.order_index, 0)
  );

INSERT INTO price_catalog_doctor_overrides (
    procedure_id,
    staff_id,
    price,
    price_text,
    pricing_config,
    created_at,
    updated_at
)
SELECT
    dpp.procedure_id,
    dpp.staff_id,
    dpp.price,
    dpp.price_text,
    dpp.pricing_config,
    COALESCE(dpp.created_at, CURRENT_TIMESTAMP),
    COALESCE(dpp.updated_at, CURRENT_TIMESTAMP)
FROM doctor_procedure_prices dpp
LEFT JOIN price_catalog_doctor_overrides pcdo
    ON pcdo.staff_id = dpp.staff_id
   AND pcdo.procedure_id = dpp.procedure_id
WHERE pcdo.id IS NULL;
