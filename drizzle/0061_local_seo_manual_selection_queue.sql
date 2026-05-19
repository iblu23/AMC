-- Migration: Add local_seo_manual_selection_queue table for gated generation workflow
-- Created: 2026-05-19

CREATE TABLE IF NOT EXISTS local_seo_manual_selection_queue (
    id SERIAL PRIMARY KEY,
    selection_type VARCHAR(50) NOT NULL CHECK (selection_type IN ('doctor_procedure_location', 'content_location')),
    -- For doctor-procedure-location triplets
    staff_id INTEGER REFERENCES staff(id) ON DELETE CASCADE,
    procedure_id INTEGER REFERENCES procedures(id) ON DELETE CASCADE,
    -- For content locations (procedure/staff/news/patient_content + location)
    entity_type VARCHAR(50) CHECK (entity_type IN ('procedure', 'staff', 'news', 'patient_content')),
    entity_id INTEGER,
    -- Common: location is required for all selections
    location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    -- Selection status workflow
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'generating', 'completed', 'failed', 'cancelled')),
    -- Gating: all three parameters must be confirmed before generation
    doctor_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    procedure_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    location_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    -- Generation tracking
    generation_attempts INTEGER NOT NULL DEFAULT 0,
    generated_content_location_id INTEGER REFERENCES content_locations(id) ON DELETE SET NULL,
    generated_dplp_id INTEGER REFERENCES doctor_procedure_landing_pages(id) ON DELETE SET NULL,
    -- Error tracking
    last_error TEXT,
    -- Audit
    selected_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    confirmed_at TIMESTAMP,
    generated_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_local_seo_queue_status ON local_seo_manual_selection_queue(status);
CREATE INDEX IF NOT EXISTS idx_local_seo_queue_type ON local_seo_manual_selection_queue(selection_type);
CREATE INDEX IF NOT EXISTS idx_local_seo_queue_staff ON local_seo_manual_selection_queue(staff_id) WHERE staff_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_local_seo_queue_procedure ON local_seo_manual_selection_queue(procedure_id) WHERE procedure_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_local_seo_queue_location ON local_seo_manual_selection_queue(location_id);
CREATE INDEX IF NOT EXISTS idx_local_seo_queue_entity ON local_seo_manual_selection_queue(entity_type, entity_id) WHERE entity_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_local_seo_queue_pending_confirmed ON local_seo_manual_selection_queue(status, doctor_confirmed, procedure_confirmed, location_confirmed) WHERE status = 'pending';

-- Unique constraint: prevent duplicate selections for same combination
CREATE UNIQUE INDEX IF NOT EXISTS idx_local_seo_queue_unique_dpl 
ON local_seo_manual_selection_queue(staff_id, procedure_id, location_id) 
WHERE selection_type = 'doctor_procedure_location' AND status IN ('pending', 'confirmed');

CREATE UNIQUE INDEX IF NOT EXISTS idx_local_seo_queue_unique_cl 
ON local_seo_manual_selection_queue(entity_type, entity_id, location_id) 
WHERE selection_type = 'content_location' AND entity_id IS NOT NULL AND status IN ('pending', 'confirmed');

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_local_seo_queue_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_local_seo_queue_updated_at ON local_seo_manual_selection_queue;
CREATE TRIGGER trigger_update_local_seo_queue_updated_at
    BEFORE UPDATE ON local_seo_manual_selection_queue
    FOR EACH ROW
    EXECUTE FUNCTION update_local_seo_queue_updated_at();

-- Comment for documentation
COMMENT ON TABLE local_seo_manual_selection_queue IS 
'Manual selection queue for Local SEO gated generation workflow. 
Entries require explicit doctor, procedure, and location confirmation before automated generation.';
