-- Idempotent rollout for Local SEO doctor-procedure-location landing pages.
-- Required by seoCombinationEngine, localSeoGenerationService, and localSeoWizardService.

CREATE TABLE IF NOT EXISTS doctor_procedure_landing_pages (
    id SERIAL PRIMARY KEY,
    staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    procedure_id INTEGER NOT NULL REFERENCES procedures(id) ON DELETE CASCADE,
    location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    page_slug TEXT NOT NULL,
    title_variant TEXT,
    description_variant TEXT,
    h1_override TEXT,
    focus_keywords TEXT,
    canonical_url TEXT,
    schema_markup JSON,
    ai_generated_content TEXT,
    ai_content_status ai_content_status DEFAULT 'pending',
    ai_generated_at TIMESTAMP,
    ai_reviewed_at TIMESTAMP,
    ai_reviewed_by INTEGER REFERENCES admin_users(id),
    linked_news_ids JSON,
    is_published INTEGER NOT NULL DEFAULT 1,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    deleted_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS dplp_staff_idx ON doctor_procedure_landing_pages(staff_id);
CREATE INDEX IF NOT EXISTS dplp_procedure_idx ON doctor_procedure_landing_pages(procedure_id);
CREATE INDEX IF NOT EXISTS dplp_location_idx ON doctor_procedure_landing_pages(location_id);
CREATE INDEX IF NOT EXISTS dplp_published_idx ON doctor_procedure_landing_pages(is_published);
CREATE INDEX IF NOT EXISTS dplp_deleted_idx ON doctor_procedure_landing_pages(is_deleted);
CREATE INDEX IF NOT EXISTS dplp_slug_idx ON doctor_procedure_landing_pages(page_slug);

CREATE UNIQUE INDEX IF NOT EXISTS dplp_unique_triple_idx
    ON doctor_procedure_landing_pages(staff_id, procedure_id, location_id);

CREATE UNIQUE INDEX IF NOT EXISTS dplp_location_slug_unique_idx
    ON doctor_procedure_landing_pages(location_id, page_slug);
