ALTER TABLE IF EXISTS site_visit_events
    ADD COLUMN IF NOT EXISTS full_path TEXT,
    ADD COLUMN IF NOT EXISTS query_string TEXT,
    ADD COLUMN IF NOT EXISTS page_title TEXT,
    ADD COLUMN IF NOT EXISTS event_type TEXT NOT NULL DEFAULT 'page_view',
    ADD COLUMN IF NOT EXISTS landing_path TEXT,
    ADD COLUMN IF NOT EXISTS referrer_domain TEXT,
    ADD COLUMN IF NOT EXISTS utm_source TEXT,
    ADD COLUMN IF NOT EXISTS utm_medium TEXT,
    ADD COLUMN IF NOT EXISTS utm_campaign TEXT,
    ADD COLUMN IF NOT EXISTS utm_term TEXT,
    ADD COLUMN IF NOT EXISTS utm_content TEXT,
    ADD COLUMN IF NOT EXISTS language TEXT,
    ADD COLUMN IF NOT EXISTS timezone TEXT,
    ADD COLUMN IF NOT EXISTS user_agent TEXT,
    ADD COLUMN IF NOT EXISTS platform TEXT,
    ADD COLUMN IF NOT EXISTS viewport_width INTEGER,
    ADD COLUMN IF NOT EXISTS viewport_height INTEGER,
    ADD COLUMN IF NOT EXISTS screen_width INTEGER,
    ADD COLUMN IF NOT EXISTS screen_height INTEGER,
    ADD COLUMN IF NOT EXISTS color_depth INTEGER,
    ADD COLUMN IF NOT EXISTS pixel_ratio_x100 INTEGER,
    ADD COLUMN IF NOT EXISTS hardware_concurrency INTEGER,
    ADD COLUMN IF NOT EXISTS device_memory_gb INTEGER,
    ADD COLUMN IF NOT EXISTS connection_effective_type TEXT,
    ADD COLUMN IF NOT EXISTS network_rtt_ms INTEGER,
    ADD COLUMN IF NOT EXISTS network_downlink_kbps INTEGER;

CREATE INDEX IF NOT EXISTS site_visit_events_event_type_idx
    ON site_visit_events (event_type);

CREATE INDEX IF NOT EXISTS site_visit_events_utm_source_idx
    ON site_visit_events (utm_source);
