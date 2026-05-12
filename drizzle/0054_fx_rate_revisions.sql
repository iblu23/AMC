-- Migration: fx_rate_revisions — Phase 3 immutable snapshot revisions
-- Every FX refresh generates a new revision row for auditability and CDN caching.

CREATE TABLE IF NOT EXISTS "fx_rate_revisions" (
    "id"             SERIAL PRIMARY KEY,
    "revision"       TEXT        NOT NULL UNIQUE,
    "effective_date" TEXT        NOT NULL,
    "fetched_at"     TEXT        NOT NULL,
    "source"         TEXT        NOT NULL DEFAULT 'NBP',
    "rate_count"     INTEGER     NOT NULL DEFAULT 0,
    "rates_hash"     TEXT        NOT NULL DEFAULT '',
    "created_at"     TIMESTAMP   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "fx_rate_revisions_effective_date_idx"
    ON "fx_rate_revisions" USING btree ("effective_date");

CREATE INDEX IF NOT EXISTS "fx_rate_revisions_created_at_idx"
    ON "fx_rate_revisions" USING btree ("created_at" DESC);
