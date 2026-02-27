-- Add SEO metadata, headings, and image_alt columns to news table
-- Idempotent: safe to run multiple times

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'news' AND column_name = 'seo_metadata'
    ) THEN
        ALTER TABLE news ADD COLUMN seo_metadata JSONB DEFAULT NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'news' AND column_name = 'headings'
    ) THEN
        ALTER TABLE news ADD COLUMN headings JSONB DEFAULT NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'news' AND column_name = 'image_alt'
    ) THEN
        ALTER TABLE news ADD COLUMN image_alt TEXT DEFAULT NULL;
    END IF;
END $$;
