-- ============================================================
-- 0035_local_seo_dominance.sql
-- Phases 1-6: NAP settings, citation management, review
-- automation, keyword clusters, scheduling columns.
-- All statements are idempotent (IF NOT EXISTS / guarded).
-- ============================================================

-- ── 1. clinic_nap_settings ──────────────────────────────────
CREATE TABLE IF NOT EXISTS clinic_nap_settings (
    id                      serial PRIMARY KEY,
    clinic_name             text        NOT NULL DEFAULT 'ART MEDICAL CENTER AMC',
    legal_name              text,
    email                   text,
    phone_primary           text,
    phone_primary_formatted text,
    phone_secondary         text,
    phone_secondary_formatted text,
    street_address          text,
    address_locality        text,
    address_region          text,
    postal_code             text,
    address_country         text        DEFAULT 'PL',
    latitude                decimal(11,8),
    longitude               decimal(11,8),
    opening_hours           jsonb,          -- OpeningHoursSpecification[]
    price_range             text,
    founding_date           text,
    map_url                 text,
    logo_url                text,
    social_links            jsonb,          -- {platform, url}[]
    gbp_account_id          text,           -- Google Business Profile account id
    gbp_location_id         text,           -- GBP location id
    gbp_refresh_token_enc   text,           -- encrypted OAuth refresh token
    gbp_last_synced_at      timestamp,
    gbp_sync_status         text,           -- ok | nap_drift | error | not_connected
    gbp_nap_diff            jsonb,          -- diff result from last sync
    updated_at              timestamp       NOT NULL DEFAULT NOW(),
    updated_by              integer
);

-- Ensure only one row via partial unique index
CREATE UNIQUE INDEX IF NOT EXISTS clinic_nap_settings_singleton_idx
    ON clinic_nap_settings ((1));

-- Seed default row if empty
INSERT INTO clinic_nap_settings (id) VALUES (1)
ON CONFLICT DO NOTHING;

-- ── 2. citation_sources ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS citation_sources (
    id              serial PRIMARY KEY,
    name            text        NOT NULL,
    url             text        NOT NULL,
    category        text        NOT NULL DEFAULT 'general', -- medical | general | local
    nap_status      text        NOT NULL DEFAULT 'unchecked', -- consistent | inconsistent | unchecked
    last_checked_at timestamp,
    listed_name     text,
    listed_phone    text,
    listed_address  text,
    notes           text,
    is_monitored    integer     NOT NULL DEFAULT 1,
    order_index     integer     NOT NULL DEFAULT 0,
    created_at      timestamp   NOT NULL DEFAULT NOW(),
    updated_at      timestamp   NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS citation_sources_url_idx ON citation_sources (url);
CREATE INDEX IF NOT EXISTS citation_sources_status_idx    ON citation_sources (nap_status);
CREATE INDEX IF NOT EXISTS citation_sources_category_idx  ON citation_sources (category);

-- Seed priority directories
INSERT INTO citation_sources (name, url, category, order_index) VALUES
    ('Google Business Profile', 'https://business.google.com',         'general', 1),
    ('ZnanyLekarz',             'https://www.znanyLekarz.pl',           'medical', 2),
    ('Doctolib',                'https://www.doctolib.pl',              'medical', 3),
    ('Facebook',                'https://www.facebook.com',             'general', 4),
    ('Bing Places',             'https://www.bingplaces.com',           'general', 5),
    ('Apple Maps Connect',      'https://mapsconnect.apple.com',        'general', 6),
    ('Waze',                    'https://www.waze.com',                 'general', 7),
    ('Foursquare',              'https://foursquare.com',               'general', 8),
    ('Yelp',                    'https://www.yelp.com',                 'general', 9),
    ('Healthgrades',            'https://www.healthgrades.com',         'medical', 10)
ON CONFLICT (url) DO NOTHING;

-- ── 3. review_automation_config ─────────────────────────────
CREATE TABLE IF NOT EXISTS review_automation_config (
    id                          serial PRIMARY KEY,
    is_enabled                  integer     NOT NULL DEFAULT 0,
    delay_days                  integer     NOT NULL DEFAULT 7,
    gbp_review_link             text,
    email_subject               text        NOT NULL DEFAULT 'Jak oceniasz wizytę w AMC?',
    email_template_html         text,
    email_template_text         text,
    require_gdpr_marketing      integer     NOT NULL DEFAULT 1,
    max_requests_per_patient    integer     NOT NULL DEFAULT 1,
    updated_at                  timestamp   NOT NULL DEFAULT NOW(),
    updated_by                  integer
);

INSERT INTO review_automation_config (id) VALUES (1)
ON CONFLICT DO NOTHING;

-- ── 4. review_requests ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS review_requests (
    id                      serial PRIMARY KEY,
    booking_id              integer,
    patient_email_hash      text        NOT NULL,  -- SHA-256 hex, no PII stored
    channel                 text        NOT NULL DEFAULT 'email', -- email | sms
    status                  text        NOT NULL DEFAULT 'pending', -- pending | sent | opened | completed | opted_out
    gdpr_consent_confirmed  integer     NOT NULL DEFAULT 0,
    sent_at                 timestamp,
    opened_at               timestamp,
    completed_at            timestamp,
    unsubscribe_token       text        UNIQUE,
    created_at              timestamp   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS review_requests_booking_idx ON review_requests (booking_id);
CREATE INDEX IF NOT EXISTS review_requests_status_idx  ON review_requests (status);
CREATE INDEX IF NOT EXISTS review_requests_hash_idx    ON review_requests (patient_email_hash);

-- ── 5. keyword_clusters ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS keyword_clusters (
    id                              serial PRIMARY KEY,
    cluster_name                    text        NOT NULL,
    primary_keyword                 text        NOT NULL,
    variants                        jsonb       NOT NULL DEFAULT '[]', -- string[]
    entity_type                     text,       -- procedure | staff | news | patient_content | null=global
    location_id                     integer     REFERENCES locations(id) ON DELETE SET NULL,
    assigned_content_location_id    integer     REFERENCES content_locations(id) ON DELETE SET NULL,
    search_volume_estimate          integer,
    competition_level               text,       -- low | medium | high
    is_active                       integer     NOT NULL DEFAULT 1,
    created_at                      timestamp   NOT NULL DEFAULT NOW(),
    updated_at                      timestamp   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS keyword_clusters_entity_idx    ON keyword_clusters (entity_type);
CREATE INDEX IF NOT EXISTS keyword_clusters_location_idx  ON keyword_clusters (location_id);
CREATE INDEX IF NOT EXISTS keyword_clusters_cl_idx        ON keyword_clusters (assigned_content_location_id);
CREATE UNIQUE INDEX IF NOT EXISTS keyword_clusters_primary_unique_idx
    ON keyword_clusters (primary_keyword, entity_type, location_id)
    WHERE location_id IS NOT NULL;

-- ── 6. Scheduling columns on content_locations ──────────────
ALTER TABLE content_locations
    ADD COLUMN IF NOT EXISTS scheduled_publish_at   timestamp,
    ADD COLUMN IF NOT EXISTS auto_expire_at         timestamp;

CREATE INDEX IF NOT EXISTS content_locations_sched_idx
    ON content_locations (scheduled_publish_at)
    WHERE scheduled_publish_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS content_locations_expire_idx
    ON content_locations (auto_expire_at)
    WHERE auto_expire_at IS NOT NULL;
