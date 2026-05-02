-- Migration: make legacy site_settings columns compatible with Drizzle schema
-- The original table had setting_key NOT NULL (no default) and setting_value NOT NULL.
-- The Drizzle schema only uses key/value columns, so new inserts omit setting_key/setting_value
-- which causes a NOT NULL violation. Fix: set default empty string on legacy columns.
-- Idempotent: ALTER COLUMN ... SET DEFAULT is safe to re-run.

ALTER TABLE site_settings
    ALTER COLUMN setting_key SET DEFAULT '',
    ALTER COLUMN setting_value SET DEFAULT '';
