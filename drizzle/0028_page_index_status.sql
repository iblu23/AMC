-- SEO Command Center — Page Index Status (GSC URL Inspection cache)
-- Stores Google Search Console indexation status for pillar pages
-- Synced periodically via background job or manual refresh

CREATE TABLE IF NOT EXISTS "page_index_status" (
    "id" serial PRIMARY KEY,
    "page_key" text NOT NULL,
    "locale" text NOT NULL DEFAULT 'pl',
    "url" text NOT NULL,
    "index_status" text NOT NULL DEFAULT 'unknown',
    "coverage_state" text,
    "last_crawl" timestamp,
    "sitemap_submitted" integer NOT NULL DEFAULT 0,
    "robots_txt_state" text,
    "googlebot_blocked" integer NOT NULL DEFAULT 0,
    "page_fetch_state" text,
    "crawled_as" text,
    "user_declared_canonical" text,
    "google_selected_canonical" text,
    "mobile_usability" text,
    "rich_results" json,
    "enhancements" json,
    "gsc_last_updated" timestamp,
    "synced_at" timestamp NOT NULL DEFAULT now(),
    "created_at" timestamp NOT NULL DEFAULT now(),
    "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "page_index_status_page_locale_idx"
    ON "page_index_status" ("page_key", "locale");
CREATE INDEX IF NOT EXISTS "page_index_status_status_idx"
    ON "page_index_status" ("index_status");
CREATE INDEX IF NOT EXISTS "page_index_status_synced_idx"
    ON "page_index_status" ("synced_at");

