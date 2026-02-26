ALTER TABLE procedures
    ADD COLUMN IF NOT EXISTS detailed_description TEXT,
    ADD COLUMN IF NOT EXISTS preparations TEXT,
    ADD COLUMN IF NOT EXISTS contraindications TEXT,
    ADD COLUMN IF NOT EXISTS adverse_events TEXT;
