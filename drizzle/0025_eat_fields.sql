-- E-E-A-T fields: medically_reviewed_by, medically_reviewed_at, last_updated_at, citations
-- Applied to both `procedures` and `patient_content`.
-- All ALTERs are idempotent (IF NOT EXISTS / guarded DO blocks).

-- ─── procedures ───────────────────────────────────────────────────────────────

ALTER TABLE procedures ADD COLUMN IF NOT EXISTS medically_reviewed_by integer;
ALTER TABLE procedures ADD COLUMN IF NOT EXISTS medically_reviewed_at timestamp;
ALTER TABLE procedures ADD COLUMN IF NOT EXISTS last_updated_at timestamp;
ALTER TABLE procedures ADD COLUMN IF NOT EXISTS citations json;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'procedures_medically_reviewed_by_fkey'
          AND table_name = 'procedures'
    ) THEN
        ALTER TABLE procedures
            ADD CONSTRAINT procedures_medically_reviewed_by_fkey
            FOREIGN KEY (medically_reviewed_by) REFERENCES staff(id) ON DELETE SET NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS procedures_medically_reviewed_by_idx
    ON procedures (medically_reviewed_by);

-- ─── patient_content ──────────────────────────────────────────────────────────

ALTER TABLE patient_content ADD COLUMN IF NOT EXISTS medically_reviewed_by integer;
ALTER TABLE patient_content ADD COLUMN IF NOT EXISTS medically_reviewed_at timestamp;
ALTER TABLE patient_content ADD COLUMN IF NOT EXISTS last_updated_at timestamp;
ALTER TABLE patient_content ADD COLUMN IF NOT EXISTS citations json;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'patient_content_medically_reviewed_by_fkey'
          AND table_name = 'patient_content'
    ) THEN
        ALTER TABLE patient_content
            ADD CONSTRAINT patient_content_medically_reviewed_by_fkey
            FOREIGN KEY (medically_reviewed_by) REFERENCES staff(id) ON DELETE SET NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS patient_content_medically_reviewed_by_idx
    ON patient_content (medically_reviewed_by);
