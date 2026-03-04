-- Cookie Consent Log Table
-- Stores audit trail of user consent decisions for GDPR compliance
-- Idempotent: safe to run multiple times

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'consent_action') THEN
        CREATE TYPE consent_action AS ENUM ('accept_all', 'reject_all', 'custom', 'withdraw');
    END IF;
END$$;

CREATE TABLE IF NOT EXISTS cookie_consent_log (
    id              SERIAL PRIMARY KEY,
    consent_id      VARCHAR(64) NOT NULL,
    visitor_id      VARCHAR(64),
    preferences     JSONB NOT NULL,
    region          VARCHAR(16) NOT NULL DEFAULT 'unknown',
    ip_country      VARCHAR(4),
    user_agent      TEXT,
    consent_version VARCHAR(16) NOT NULL,
    action          consent_action NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_consent_log_consent_id ON cookie_consent_log (consent_id);
CREATE INDEX IF NOT EXISTS idx_consent_log_created_at ON cookie_consent_log (created_at);
CREATE INDEX IF NOT EXISTS idx_consent_log_region ON cookie_consent_log (region);
