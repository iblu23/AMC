CREATE TABLE IF NOT EXISTS site_visit_events (
    id SERIAL PRIMARY KEY,
    event_date TEXT NOT NULL,
    event_at TIMESTAMP NOT NULL DEFAULT NOW(),
    path TEXT NOT NULL,
    visitor_id TEXT NOT NULL,
    session_id TEXT NOT NULL,
    referrer TEXT,
    traffic_source TEXT NOT NULL DEFAULT 'direct',
    browser TEXT,
    operating_system TEXT,
    device_type TEXT,
    screen_resolution TEXT,
    country TEXT,
    city TEXT,
    is_conversion INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS site_visit_events_event_date_idx
    ON site_visit_events (event_date);

CREATE INDEX IF NOT EXISTS site_visit_events_visitor_idx
    ON site_visit_events (visitor_id);

CREATE INDEX IF NOT EXISTS site_visit_events_session_idx
    ON site_visit_events (session_id);

CREATE INDEX IF NOT EXISTS site_visit_events_source_idx
    ON site_visit_events (traffic_source);
