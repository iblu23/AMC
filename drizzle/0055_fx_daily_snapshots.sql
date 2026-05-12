-- Migration: fx_daily_snapshots
-- Durable daily exchange-rate snapshots captured just after midnight (Europe/Warsaw).
-- If NBP is unavailable the previous snapshot is copied with is_fallback = 1.

CREATE TABLE IF NOT EXISTS "fx_daily_snapshots" (
    "id"                    SERIAL          PRIMARY KEY,
    "business_date"         TEXT            NOT NULL,
    "rates_json"            JSON            NOT NULL,
    "effective_rates_json"  JSON            NOT NULL,
    "settings_json"         JSON            NOT NULL,
    "source"                TEXT            NOT NULL DEFAULT 'NBP',
    "revision"              TEXT            NOT NULL,
    "rate_count"            INTEGER         NOT NULL DEFAULT 0,
    "is_fallback"           INTEGER         NOT NULL DEFAULT 0,
    "fetched_at"            TEXT,
    "captured_at"           TIMESTAMP       NOT NULL DEFAULT NOW(),
    "created_at"            TIMESTAMP       NOT NULL DEFAULT NOW(),
    CONSTRAINT "fx_daily_snapshots_business_date_unique" UNIQUE ("business_date")
);

CREATE INDEX IF NOT EXISTS "fx_daily_snapshots_business_date_idx"
    ON "fx_daily_snapshots" USING btree ("business_date" DESC);

CREATE INDEX IF NOT EXISTS "fx_daily_snapshots_captured_at_idx"
    ON "fx_daily_snapshots" USING btree ("captured_at" DESC);
