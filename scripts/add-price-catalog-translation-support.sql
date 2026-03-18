-- Enable translation support for Price Manager entries
-- Safe to run multiple times.

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'content_entity_type')
       AND NOT EXISTS (
           SELECT 1
           FROM pg_type t
           JOIN pg_enum e ON e.enumtypid = t.oid
           WHERE t.typname = 'content_entity_type'
             AND e.enumlabel = 'price_catalog_entry'
       ) THEN
        ALTER TYPE content_entity_type ADD VALUE 'price_catalog_entry';
    END IF;
END
$$;

CREATE INDEX IF NOT EXISTS content_translations_price_catalog_entity_lang_idx
    ON content_translations (entity_id, lang)
    WHERE entity_type = 'price_catalog_entries';

CREATE INDEX IF NOT EXISTS content_translations_price_catalog_lookup_idx
    ON content_translations (entity_type, entity_id, lang, field_name);
