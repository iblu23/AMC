-- Migration: Add comprehensive SEO columns to content_locations table
-- Date: 2026-03-18
-- Purpose: Fill SEO gaps – OG tags, Twitter Card, robots directives, focus keywords, H1, image alt

-- Idempotent: each ALTER is guarded with IF NOT EXISTS

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'content_locations' AND column_name = 'og_title'
    ) THEN
        ALTER TABLE content_locations ADD COLUMN og_title TEXT;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'content_locations' AND column_name = 'og_description'
    ) THEN
        ALTER TABLE content_locations ADD COLUMN og_description TEXT;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'content_locations' AND column_name = 'og_image_url'
    ) THEN
        ALTER TABLE content_locations ADD COLUMN og_image_url TEXT;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'content_locations' AND column_name = 'og_image_alt'
    ) THEN
        ALTER TABLE content_locations ADD COLUMN og_image_alt TEXT;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'content_locations' AND column_name = 'twitter_title'
    ) THEN
        ALTER TABLE content_locations ADD COLUMN twitter_title TEXT;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'content_locations' AND column_name = 'twitter_description'
    ) THEN
        ALTER TABLE content_locations ADD COLUMN twitter_description TEXT;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'content_locations' AND column_name = 'twitter_image_url'
    ) THEN
        ALTER TABLE content_locations ADD COLUMN twitter_image_url TEXT;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'content_locations' AND column_name = 'focus_keywords'
    ) THEN
        ALTER TABLE content_locations ADD COLUMN focus_keywords TEXT;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'content_locations' AND column_name = 'robots_directives'
    ) THEN
        ALTER TABLE content_locations ADD COLUMN robots_directives TEXT DEFAULT 'index, follow';
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'content_locations' AND column_name = 'h1_override'
    ) THEN
        ALTER TABLE content_locations ADD COLUMN h1_override TEXT;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'content_locations' AND column_name = 'image_alt'
    ) THEN
        ALTER TABLE content_locations ADD COLUMN image_alt TEXT;
    END IF;
END $$;

-- Add comment for documentation
COMMENT ON COLUMN content_locations.og_title IS 'Open Graph title for social sharing';
COMMENT ON COLUMN content_locations.og_description IS 'Open Graph description for social sharing';
COMMENT ON COLUMN content_locations.og_image_url IS 'Open Graph image URL for social sharing';
COMMENT ON COLUMN content_locations.og_image_alt IS 'Open Graph image alt text';
COMMENT ON COLUMN content_locations.twitter_title IS 'Twitter Card title override';
COMMENT ON COLUMN content_locations.twitter_description IS 'Twitter Card description override';
COMMENT ON COLUMN content_locations.twitter_image_url IS 'Twitter Card image URL override';
COMMENT ON COLUMN content_locations.focus_keywords IS 'Comma-separated focus keywords for SEO scoring';
COMMENT ON COLUMN content_locations.robots_directives IS 'Robots meta directives (e.g. index, follow)';
COMMENT ON COLUMN content_locations.h1_override IS 'Custom H1 tag override for the page';
COMMENT ON COLUMN content_locations.image_alt IS 'Featured image alt text for accessibility and SEO';
