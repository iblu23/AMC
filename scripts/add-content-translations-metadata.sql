-- Migration: enrich content_translations with translation integrity metadata
-- Idempotent and backward-compatible

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN locale text NOT NULL DEFAULT 'und';
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN auto_translated integer NOT NULL DEFAULT 0;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN human_verified integer NOT NULL DEFAULT 0;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN source_lang text;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN source_locale text;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN source_value text;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN translation_provider text;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN translation_engine text;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN translation_confidence integer;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN linguistic_score integer;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN cultural_score integer;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN validation_status text NOT NULL DEFAULT 'pending';
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN validation_issues text;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN verification_notes text;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN verified_at timestamp;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN verified_by integer REFERENCES admin_users(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN slug text;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN slug_encoded text;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_translations ADD COLUMN is_rtl integer NOT NULL DEFAULT 0;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS content_translations_locale_idx
    ON content_translations (locale);

CREATE INDEX IF NOT EXISTS content_translations_lang_locale_idx
    ON content_translations (lang, locale);

CREATE INDEX IF NOT EXISTS content_translations_verification_idx
    ON content_translations (auto_translated, human_verified, validation_status);

CREATE INDEX IF NOT EXISTS content_translations_source_locale_idx
    ON content_translations (source_lang, source_locale);
