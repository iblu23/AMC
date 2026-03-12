ALTER TABLE price_catalog_entries
ADD COLUMN IF NOT EXISTS is_price_list_only INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS price_catalog_entries_price_list_only_idx
    ON price_catalog_entries (is_price_list_only);
