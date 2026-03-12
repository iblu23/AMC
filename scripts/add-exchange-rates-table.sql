CREATE TABLE IF NOT EXISTS exchange_rates (
    id SERIAL PRIMARY KEY,
    base_currency VARCHAR(3) NOT NULL DEFAULT 'PLN',
    target_currency VARCHAR(3) NOT NULL,
    rate_value DECIMAL(14, 6) NOT NULL,
    source TEXT NOT NULL DEFAULT 'manual',
    updated_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    fetched_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT exchange_rates_base_target_unique UNIQUE (base_currency, target_currency)
);

CREATE INDEX IF NOT EXISTS exchange_rates_fetched_idx ON exchange_rates(fetched_at);

INSERT INTO exchange_rates (base_currency, target_currency, rate_value, source)
VALUES
    ('PLN', 'EUR', 0.230000, 'seed'),
    ('PLN', 'USD', 0.250000, 'seed')
ON CONFLICT (base_currency, target_currency)
DO NOTHING;
