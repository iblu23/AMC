-- Price Audit Log table for comprehensive price change tracking
-- Tracks all price modifications across procedures, doctor overrides, and bulk operations

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'price_change_type') THEN
        CREATE TYPE price_change_type AS ENUM (
            'create',
            'update',
            'bulk_update',
            'archive',
            'restore',
            'duplicate',
            'doctor_override_create',
            'doctor_override_update',
            'doctor_override_delete'
        );
    END IF;
END
$$;

CREATE TABLE IF NOT EXISTS price_audit_log (
    id              SERIAL PRIMARY KEY,
    procedure_id    INTEGER REFERENCES procedures(id) ON DELETE SET NULL,
    staff_id        INTEGER REFERENCES staff(id) ON DELETE SET NULL,
    change_type     price_change_type NOT NULL,
    old_price       DECIMAL(10, 2),
    new_price       DECIMAL(10, 2),
    old_price_text  TEXT,
    new_price_text  TEXT,
    old_pricing_config JSONB,
    new_pricing_config JSONB,
    metadata        JSONB DEFAULT '{}',
    changed_by      INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    changed_by_name TEXT,
    ip_address      TEXT,
    user_agent      TEXT,
    created_at      TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS price_audit_log_procedure_idx ON price_audit_log(procedure_id);
CREATE INDEX IF NOT EXISTS price_audit_log_staff_idx ON price_audit_log(staff_id);
CREATE INDEX IF NOT EXISTS price_audit_log_changed_by_idx ON price_audit_log(changed_by);
CREATE INDEX IF NOT EXISTS price_audit_log_change_type_idx ON price_audit_log(change_type);
CREATE INDEX IF NOT EXISTS price_audit_log_created_at_idx ON price_audit_log(created_at);

-- Add is_archived column to procedures if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'procedures' AND column_name = 'is_archived'
    ) THEN
        ALTER TABLE procedures ADD COLUMN is_archived INTEGER DEFAULT 0 NOT NULL;
    END IF;
END
$$;

CREATE INDEX IF NOT EXISTS procedures_archived_idx ON procedures(is_archived);
