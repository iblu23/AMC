CREATE TABLE IF NOT EXISTS currency_display_preferences (
    id SERIAL PRIMARY KEY,
    admin_user_id INTEGER REFERENCES admin_users(id) ON DELETE CASCADE,
    visitor_token TEXT,
    preferred_currency VARCHAR(3) NOT NULL DEFAULT 'PLN',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT currency_display_preferences_currency_check CHECK (preferred_currency IN ('PLN', 'EUR', 'USD')),
    CONSTRAINT currency_display_preferences_owner_check CHECK (admin_user_id IS NOT NULL OR visitor_token IS NOT NULL)
);

CREATE UNIQUE INDEX IF NOT EXISTS currency_display_preferences_admin_user_idx
    ON currency_display_preferences(admin_user_id)
    WHERE admin_user_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS currency_display_preferences_visitor_token_idx
    ON currency_display_preferences(visitor_token)
    WHERE visitor_token IS NOT NULL;

CREATE TABLE IF NOT EXISTS exchange_rate_settings (
    id SERIAL PRIMARY KEY,
    base_currency VARCHAR(3) NOT NULL DEFAULT 'PLN',
    target_currency VARCHAR(3) NOT NULL,
    margin_bps INTEGER NOT NULL DEFAULT 0,
    rounding_mode TEXT NOT NULL DEFAULT 'HALF_UP',
    rounding_increment DECIMAL(10, 4) NOT NULL DEFAULT 0.01,
    is_active INTEGER NOT NULL DEFAULT 1,
    updated_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT exchange_rate_settings_pair_unique UNIQUE (base_currency, target_currency),
    CONSTRAINT exchange_rate_settings_target_check CHECK (target_currency IN ('EUR', 'USD')),
    CONSTRAINT exchange_rate_settings_margin_check CHECK (margin_bps BETWEEN 0 AND 5000),
    CONSTRAINT exchange_rate_settings_rounding_increment_check CHECK (rounding_increment > 0)
);

CREATE INDEX IF NOT EXISTS exchange_rate_settings_active_idx
    ON exchange_rate_settings(is_active);

CREATE TABLE IF NOT EXISTS exchange_rate_audit_log (
    id SERIAL PRIMARY KEY,
    base_currency VARCHAR(3) NOT NULL DEFAULT 'PLN',
    target_currency VARCHAR(3) NOT NULL,
    previous_rate DECIMAL(14, 6),
    next_rate DECIMAL(14, 6),
    previous_margin_bps INTEGER,
    next_margin_bps INTEGER,
    source TEXT NOT NULL DEFAULT 'manual',
    reason TEXT,
    updated_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT exchange_rate_audit_target_check CHECK (target_currency IN ('EUR', 'USD'))
);

CREATE INDEX IF NOT EXISTS exchange_rate_audit_log_pair_idx
    ON exchange_rate_audit_log(base_currency, target_currency);

CREATE INDEX IF NOT EXISTS exchange_rate_audit_log_created_idx
    ON exchange_rate_audit_log(created_at);

INSERT INTO exchange_rate_settings (base_currency, target_currency, margin_bps, rounding_mode, rounding_increment, is_active)
VALUES
    ('PLN', 'EUR', 0, 'HALF_UP', 0.01, 1),
    ('PLN', 'USD', 0, 'HALF_UP', 0.01, 1)
ON CONFLICT (base_currency, target_currency)
DO NOTHING;
