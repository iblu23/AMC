-- GDPR / RODO compliance tables
-- Idempotent migration for processing records and data subject rights workflow

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'gdpr_lawful_basis') THEN
        CREATE TYPE gdpr_lawful_basis AS ENUM (
            'consent',
            'contract',
            'legal_obligation',
            'vital_interests',
            'public_task',
            'legitimate_interests'
        );
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'gdpr_special_category_basis') THEN
        CREATE TYPE gdpr_special_category_basis AS ENUM (
            'explicit_consent',
            'healthcare_treatment',
            'public_health',
            'legal_claims',
            'not_applicable'
        );
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'gdpr_data_request_type') THEN
        CREATE TYPE gdpr_data_request_type AS ENUM (
            'access',
            'rectification',
            'erasure',
            'restriction',
            'portability',
            'objection',
            'withdraw_consent'
        );
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'gdpr_data_request_status') THEN
        CREATE TYPE gdpr_data_request_status AS ENUM (
            'received',
            'in_review',
            'identity_verification_required',
            'in_progress',
            'completed',
            'rejected'
        );
    END IF;
END$$;

CREATE TABLE IF NOT EXISTS gdpr_processing_activities (
    id                      SERIAL PRIMARY KEY,
    activity_name           TEXT NOT NULL,
    purpose                 TEXT NOT NULL,
    data_categories         JSONB NOT NULL,
    lawful_basis            gdpr_lawful_basis NOT NULL,
    special_category_basis  gdpr_special_category_basis NOT NULL DEFAULT 'not_applicable',
    retention_period        TEXT NOT NULL,
    processor_name          TEXT,
    transfer_safeguards     TEXT,
    security_measures       JSONB NOT NULL,
    dpia_required           INTEGER NOT NULL DEFAULT 0,
    dpia_completed_at       TIMESTAMPTZ,
    dpo_reviewed_at         TIMESTAMPTZ,
    last_reviewed_at        TIMESTAMPTZ,
    is_active               INTEGER NOT NULL DEFAULT 1,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT gdpr_processing_activities_activity_name_unique UNIQUE (activity_name)
);

CREATE INDEX IF NOT EXISTS idx_gdpr_processing_activities_lawful_basis
    ON gdpr_processing_activities (lawful_basis);
CREATE INDEX IF NOT EXISTS idx_gdpr_processing_activities_special_basis
    ON gdpr_processing_activities (special_category_basis);
CREATE INDEX IF NOT EXISTS idx_gdpr_processing_activities_is_active
    ON gdpr_processing_activities (is_active);

CREATE TABLE IF NOT EXISTS gdpr_data_requests (
    id                          SERIAL PRIMARY KEY,
    request_reference           TEXT NOT NULL,
    request_type                gdpr_data_request_type NOT NULL,
    request_status              gdpr_data_request_status NOT NULL DEFAULT 'received',
    requester_full_name         TEXT NOT NULL,
    requester_email             TEXT NOT NULL,
    requester_phone             TEXT,
    requester_country           TEXT,
    preferred_locale            VARCHAR(8),
    request_details             TEXT,
    legal_notes                 TEXT,
    verification_token          TEXT,
    verification_completed_at   TIMESTAMPTZ,
    resolved_at                 TIMESTAMPTZ,
    due_at                      TIMESTAMPTZ,
    assigned_to_admin_user_id   INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT gdpr_data_requests_reference_unique UNIQUE (request_reference)
);

CREATE INDEX IF NOT EXISTS idx_gdpr_data_requests_requester_email
    ON gdpr_data_requests (requester_email);
CREATE INDEX IF NOT EXISTS idx_gdpr_data_requests_request_type
    ON gdpr_data_requests (request_type);
CREATE INDEX IF NOT EXISTS idx_gdpr_data_requests_request_status
    ON gdpr_data_requests (request_status);
CREATE INDEX IF NOT EXISTS idx_gdpr_data_requests_due_at
    ON gdpr_data_requests (due_at);
