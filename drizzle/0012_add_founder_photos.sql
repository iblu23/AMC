-- Migration: Add founder_photos table
-- Stores photo metadata for clinic founders with optional staff association

CREATE TABLE IF NOT EXISTS founder_photos (
    id              SERIAL PRIMARY KEY,
    staff_id        INTEGER REFERENCES staff(id) ON DELETE SET NULL,
    display_name    TEXT,
    display_title   TEXT,
    filename        TEXT,
    url             TEXT NOT NULL,
    thumbnail_url   TEXT,
    original_name   TEXT,
    original_url    TEXT,
    webp_url        TEXT,
    avif_url        TEXT,
    storage_folder  TEXT,
    alt_text        TEXT,
    caption         TEXT,
    order_index     INTEGER NOT NULL DEFAULT 0,
    is_featured     INTEGER NOT NULL DEFAULT 0,
    is_active       INTEGER NOT NULL DEFAULT 1,
    size            INTEGER,
    mime_type       TEXT,
    width           INTEGER,
    height          INTEGER,
    created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS founder_photos_staff_idx    ON founder_photos (staff_id);
CREATE INDEX IF NOT EXISTS founder_photos_order_idx    ON founder_photos (order_index);
CREATE INDEX IF NOT EXISTS founder_photos_active_idx   ON founder_photos (is_active);
CREATE INDEX IF NOT EXISTS founder_photos_featured_idx ON founder_photos (is_featured);
