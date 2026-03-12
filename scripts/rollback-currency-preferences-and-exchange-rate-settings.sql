-- Rollback for: add-currency-preferences-and-exchange-rate-settings.sql
-- WARNING: This removes feature tables and all stored preference/settings/audit data.

DROP TABLE IF EXISTS exchange_rate_audit_log;
DROP TABLE IF EXISTS exchange_rate_settings;
DROP TABLE IF EXISTS currency_display_preferences;
