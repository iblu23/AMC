CREATE TABLE IF NOT EXISTS site_visits (
    id SERIAL PRIMARY KEY,
    visit_date TEXT NOT NULL,
    count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS site_visits_visit_date_idx
    ON site_visits (visit_date);
