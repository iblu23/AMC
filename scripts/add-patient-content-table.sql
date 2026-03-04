-- Patient Content table for dynamic "Dla Pacjentów" page management
-- Idempotent: safe to run multiple times

DO $$ BEGIN
    CREATE TABLE IF NOT EXISTS patient_content (
        id SERIAL PRIMARY KEY,
        content_type TEXT NOT NULL,          -- 'guide' | 'preparation' | 'faq' | 'resource'
        title TEXT NOT NULL,
        slug TEXT NOT NULL,
        summary TEXT,
        content TEXT,
        icon_key TEXT,                       -- lucide icon identifier
        category TEXT,                       -- e.g. 'before-visit', 'post-op', 'stay', 'finance'
        file_url TEXT,                       -- downloadable resource URL
        file_name TEXT,
        image_url TEXT,
        seo_metadata JSONB,
        order_index INTEGER NOT NULL DEFAULT 0,
        is_published INTEGER NOT NULL DEFAULT 0,
        published_at TIMESTAMP,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
EXCEPTION WHEN duplicate_table THEN
    NULL;
END $$;

-- Indexes (idempotent via IF NOT EXISTS)
CREATE UNIQUE INDEX IF NOT EXISTS patient_content_slug_idx ON patient_content (slug);
CREATE INDEX IF NOT EXISTS patient_content_type_idx ON patient_content (content_type);
CREATE INDEX IF NOT EXISTS patient_content_category_idx ON patient_content (category);
CREATE INDEX IF NOT EXISTS patient_content_published_idx ON patient_content (is_published);
CREATE INDEX IF NOT EXISTS patient_content_order_idx ON patient_content (order_index);

-- Seed default content from the previously hardcoded patient info cards
INSERT INTO patient_content (content_type, title, slug, summary, icon_key, category, order_index, is_published, published_at)
SELECT * FROM (VALUES
    ('guide', 'Przygotowanie', 'przygotowanie', 'Dowiedz się jak przygotować się do pierwszej wizyty i planowanego zabiegu.', 'ClipboardList', 'before-visit', 0, 1, CURRENT_TIMESTAMP),
    ('guide', 'Rekonwalescencja', 'rekonwalescencja', 'Wskazówki dotyczące opieki pooperacyjnej dla szybkiego i bezpiecznego powrotu do formy.', 'Bed', 'post-op', 1, 1, CURRENT_TIMESTAMP),
    ('guide', 'Pobyt w Klinice', 'pobyt-w-klinice', 'Zapewniamy najwyższy standard opieki i komfortowy pobyt w naszych apartamentach.', 'Coffee', 'stay', 2, 1, CURRENT_TIMESTAMP)
) AS seed(content_type, title, slug, summary, icon_key, category, order_index, is_published, published_at)
WHERE NOT EXISTS (SELECT 1 FROM patient_content LIMIT 1);
