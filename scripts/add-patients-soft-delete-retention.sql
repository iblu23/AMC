-- Migration: add soft-delete and retention flags to patients
-- Purpose: preserve medical records for legal retention windows (Polish Patient Rights Act Art. 29)
-- Idempotent: safe to run multiple times

DO $$ BEGIN
    ALTER TABLE patients ADD COLUMN is_deleted integer NOT NULL DEFAULT 0;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE patients ADD COLUMN deleted_at timestamp;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE patients ADD COLUMN retention_until timestamp;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS patients_is_deleted_idx ON patients (is_deleted);
CREATE INDEX IF NOT EXISTS patients_retention_until_idx ON patients (retention_until);

-- Backfill any previously deactivated rows as deleted records with retention marker.
-- This is conservative and only applies where the row is inactive and not already marked deleted.
UPDATE patients
SET
    is_deleted = 1,
    deleted_at = COALESCE(deleted_at, NOW()),
    retention_until = COALESCE(retention_until, NOW() + INTERVAL '20 years')
WHERE is_active = 0
  AND is_deleted = 0;
