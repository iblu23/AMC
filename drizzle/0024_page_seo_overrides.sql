-- SEO Command Center — per-page per-locale overrides table.
-- Consumed at SSR by pillar pages via loadPageSeoOverride(pageKey, locale).
-- A missing row (or all-null fields) falls back to the hardcoded meta in page.tsx.

CREATE TABLE IF NOT EXISTS "page_seo_overrides" (
    "id" serial PRIMARY KEY,
    "page_key" text NOT NULL,
    "locale" text NOT NULL,
    "title_tag" text,
    "meta_description" text,
    "canonical_url" text,
    "h1_override" text,
    "focus_keywords" text,
    "meta_robots" text,
    "noindex" integer NOT NULL DEFAULT 0,
    "og_title" text,
    "og_description" text,
    "og_image_url" text,
    "og_image_alt" text,
    "twitter_card" text,
    "twitter_title" text,
    "twitter_description" text,
    "hreflang_overrides" json,
    "schema_markup" json,
    "breadcrumbs_enabled" integer NOT NULL DEFAULT 1,
    "seo_score" integer,
    "updated_by" integer,
    "created_at" timestamp NOT NULL DEFAULT now(),
    "updated_at" timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "page_seo_overrides_page_locale_idx"
    ON "page_seo_overrides" ("page_key", "locale");
CREATE INDEX IF NOT EXISTS "page_seo_overrides_page_idx"
    ON "page_seo_overrides" ("page_key");
