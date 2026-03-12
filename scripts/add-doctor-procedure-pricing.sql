CREATE TABLE IF NOT EXISTS doctor_procedure_prices (
    id SERIAL PRIMARY KEY,
    procedure_id INTEGER NOT NULL REFERENCES procedures(id) ON DELETE CASCADE,
    staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    price DECIMAL(10, 2) NOT NULL,
    price_text TEXT,
    pricing_config JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS doctor_procedure_prices_unique_idx
    ON doctor_procedure_prices (staff_id, procedure_id);

CREATE INDEX IF NOT EXISTS doctor_procedure_prices_procedure_idx
    ON doctor_procedure_prices (procedure_id);

CREATE INDEX IF NOT EXISTS doctor_procedure_prices_staff_idx
    ON doctor_procedure_prices (staff_id);
