-- Price catalog schema migration extracted from runtime bootstrap logic.
-- Apply this migration before starting application instances.

CREATE TABLE IF NOT EXISTS price_catalog_entries (
    id SERIAL PRIMARY KEY,
    procedure_id INTEGER REFERENCES procedures(id) ON DELETE SET NULL,
    procedure_name TEXT,
    name TEXT,
    slug TEXT,
    category TEXT,
    subcategory TEXT,
    short_description TEXT,
    description TEXT,
    additional_fields JSONB,
    additional_costs JSONB,
    duration TEXT,
    duration_minutes INTEGER,
    image_url TEXT,
    exact_price DECIMAL(10, 2),
    price_range_min DECIMAL(10, 2),
    price_range_max DECIMAL(10, 2),
    price DECIMAL(10, 2),
    price_text TEXT,
    pricing_config JSONB,
    is_active INTEGER NOT NULL DEFAULT 1,
    is_archived INTEGER NOT NULL DEFAULT 0,
    is_price_list_only INTEGER NOT NULL DEFAULT 0,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE price_catalog_entries
ADD COLUMN IF NOT EXISTS name TEXT,
ADD COLUMN IF NOT EXISTS procedure_name TEXT,
ADD COLUMN IF NOT EXISTS slug TEXT,
ADD COLUMN IF NOT EXISTS category TEXT,
ADD COLUMN IF NOT EXISTS subcategory TEXT,
ADD COLUMN IF NOT EXISTS short_description TEXT,
ADD COLUMN IF NOT EXISTS description TEXT,
ADD COLUMN IF NOT EXISTS additional_fields JSONB,
ADD COLUMN IF NOT EXISTS additional_costs JSONB,
ADD COLUMN IF NOT EXISTS duration TEXT,
ADD COLUMN IF NOT EXISTS duration_minutes INTEGER,
ADD COLUMN IF NOT EXISTS image_url TEXT,
ADD COLUMN IF NOT EXISTS exact_price DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS price_range_min DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS price_range_max DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS is_price_list_only INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS price_catalog_entries_procedure_idx
    ON price_catalog_entries (procedure_id)
    WHERE procedure_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS price_catalog_entries_name_idx
    ON price_catalog_entries (name);
CREATE INDEX IF NOT EXISTS price_catalog_entries_slug_idx
    ON price_catalog_entries (slug);
CREATE INDEX IF NOT EXISTS price_catalog_entries_category_idx
    ON price_catalog_entries (category);
CREATE INDEX IF NOT EXISTS price_catalog_entries_active_idx
    ON price_catalog_entries (is_active);
CREATE INDEX IF NOT EXISTS price_catalog_entries_archived_idx
    ON price_catalog_entries (is_archived);
CREATE INDEX IF NOT EXISTS price_catalog_entries_price_list_only_idx
    ON price_catalog_entries (is_price_list_only);
CREATE INDEX IF NOT EXISTS price_catalog_entries_display_order_idx
    ON price_catalog_entries (display_order);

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
    amount_mode TEXT NOT NULL DEFAULT 'exact',
    amount_min DECIMAL(10, 2),
    amount_max DECIMAL(10, 2),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE price_catalog_additional_costs
ADD COLUMN IF NOT EXISTS amount_mode TEXT,
ADD COLUMN IF NOT EXISTS amount_min DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS amount_max DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS required INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS counts_toward_max INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS price_catalog_additional_costs_entry_idx
    ON price_catalog_additional_costs (price_catalog_entry_id);

CREATE TABLE IF NOT EXISTS price_catalog_doctor_overrides (
    id SERIAL PRIMARY KEY,
    price_catalog_entry_id INTEGER REFERENCES price_catalog_entries(id) ON DELETE CASCADE,
    procedure_id INTEGER REFERENCES procedures(id) ON DELETE SET NULL,
    name TEXT,
    staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    price DECIMAL(10, 2) NOT NULL,
    price_text TEXT,
    pricing_config JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE price_catalog_doctor_overrides
ADD COLUMN IF NOT EXISTS price_catalog_entry_id INTEGER,
ADD COLUMN IF NOT EXISTS name TEXT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'price_catalog_doctor_overrides_entry_fk'
    ) THEN
        ALTER TABLE price_catalog_doctor_overrides
        ADD CONSTRAINT price_catalog_doctor_overrides_entry_fk
        FOREIGN KEY (price_catalog_entry_id)
        REFERENCES price_catalog_entries(id)
        ON DELETE CASCADE;
    END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS price_catalog_doctor_overrides_staff_entry_unique_idx
    ON price_catalog_doctor_overrides (staff_id, price_catalog_entry_id);
CREATE INDEX IF NOT EXISTS price_catalog_doctor_overrides_entry_idx
    ON price_catalog_doctor_overrides (price_catalog_entry_id);
CREATE INDEX IF NOT EXISTS price_catalog_doctor_overrides_procedure_idx
    ON price_catalog_doctor_overrides (procedure_id);
CREATE INDEX IF NOT EXISTS price_catalog_doctor_overrides_staff_idx
    ON price_catalog_doctor_overrides (staff_id);

CREATE TABLE IF NOT EXISTS price_manager_category_options (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE price_manager_category_options
ADD COLUMN IF NOT EXISTS name TEXT,
ADD COLUMN IF NOT EXISTS order_index INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE UNIQUE INDEX IF NOT EXISTS price_manager_category_options_name_unique_idx
    ON price_manager_category_options (LOWER(name));
CREATE INDEX IF NOT EXISTS price_manager_category_options_order_idx
    ON price_manager_category_options (order_index);

CREATE TABLE IF NOT EXISTS price_manager_procedure_name_options (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    procedure_id INTEGER REFERENCES procedures(id) ON DELETE CASCADE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE price_manager_procedure_name_options
ADD COLUMN IF NOT EXISTS name TEXT,
ADD COLUMN IF NOT EXISTS procedure_id INTEGER REFERENCES procedures(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE UNIQUE INDEX IF NOT EXISTS price_manager_procedure_name_options_name_proc_unique_idx
    ON price_manager_procedure_name_options (LOWER(name), COALESCE(procedure_id, 0));
CREATE INDEX IF NOT EXISTS price_manager_procedure_name_options_procedure_idx
    ON price_manager_procedure_name_options (procedure_id);

CREATE TABLE IF NOT EXISTS price_manager_additional_cost_label_options (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE price_manager_additional_cost_label_options
ADD COLUMN IF NOT EXISTS name TEXT,
ADD COLUMN IF NOT EXISTS order_index INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE UNIQUE INDEX IF NOT EXISTS price_manager_additional_cost_label_options_name_unique_idx
    ON price_manager_additional_cost_label_options (LOWER(name));
CREATE INDEX IF NOT EXISTS price_manager_additional_cost_label_options_order_idx
    ON price_manager_additional_cost_label_options (order_index);
