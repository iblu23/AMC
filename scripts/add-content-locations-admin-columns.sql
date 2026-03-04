-- Migration: Create location SEO tables with admin management support
-- Creates locations, content_locations (with admin columns), and revision history
-- Idempotent: safe to run multiple times

-- Create required enums (idempotent)
DO $$ BEGIN
    CREATE TYPE location_type AS ENUM ('city', 'region', 'country', 'metro_area', 'district');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE content_entity_type AS ENUM ('procedure', 'staff', 'news', 'patient_content', 'service');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE ai_content_status AS ENUM ('pending', 'generating', 'review_required', 'approved', 'published', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Locations table
CREATE TABLE IF NOT EXISTS locations (
    id serial PRIMARY KEY,
    name text NOT NULL,
    slug text NOT NULL,
    type location_type NOT NULL DEFAULT 'city',
    country text NOT NULL,
    country_code text NOT NULL,
    region text,
    region_code text,
    postal_code text,
    latitude numeric(10,8),
    longitude numeric(11,8),
    population integer,
    distance_from_clinic_km integer,
    is_active integer NOT NULL DEFAULT 1,
    is_primary integer NOT NULL DEFAULT 0,
    order_index integer NOT NULL DEFAULT 0,
    meta_title text,
    meta_description text,
    seo_keywords text,
    parking_info text,
    public_transport_info text,
    accommodation_info text,
    local_insurance_partners json,
    nearby_landmarks json,
    created_at timestamp NOT NULL DEFAULT NOW(),
    updated_at timestamp NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS locations_slug_idx ON locations (slug);
CREATE INDEX IF NOT EXISTS locations_country_idx ON locations (country);
CREATE INDEX IF NOT EXISTS locations_type_idx ON locations (type);
CREATE INDEX IF NOT EXISTS locations_active_idx ON locations (is_active);
CREATE INDEX IF NOT EXISTS locations_primary_idx ON locations (is_primary);
CREATE INDEX IF NOT EXISTS locations_distance_idx ON locations (distance_from_clinic_km);

-- Content Locations table (with admin management columns)
CREATE TABLE IF NOT EXISTS content_locations (
    id serial PRIMARY KEY,
    entity_type content_entity_type NOT NULL,
    entity_id integer NOT NULL,
    location_id integer NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    title_variant text,
    description_variant text,
    content_variant text,
    ai_generated_content text,
    ai_content_status ai_content_status DEFAULT 'pending',
    ai_generated_at timestamp,
    ai_reviewed_at timestamp,
    ai_reviewed_by integer REFERENCES admin_users(id),
    local_testimonial_ids json,
    canonical_url text,
    is_canonical integer NOT NULL DEFAULT 0,
    hreflang_overrides json,
    page_views integer DEFAULT 0,
    last_viewed_at timestamp,
    -- Admin management columns
    schema_markup jsonb,
    is_published integer NOT NULL DEFAULT 1,
    published_at timestamp,
    published_by integer REFERENCES admin_users(id),
    is_deleted integer NOT NULL DEFAULT 0,
    deleted_at timestamp,
    deleted_by integer REFERENCES admin_users(id),
    last_edited_by integer REFERENCES admin_users(id),
    created_at timestamp NOT NULL DEFAULT NOW(),
    updated_at timestamp NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS content_locations_entity_idx ON content_locations (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS content_locations_location_idx ON content_locations (location_id);
CREATE UNIQUE INDEX IF NOT EXISTS content_locations_unique_idx ON content_locations (entity_type, entity_id, location_id);
CREATE INDEX IF NOT EXISTS content_locations_canonical_idx ON content_locations (canonical_url);
CREATE INDEX IF NOT EXISTS content_locations_status_idx ON content_locations (ai_content_status);
CREATE INDEX IF NOT EXISTS content_locations_is_deleted_idx ON content_locations (is_deleted);
CREATE INDEX IF NOT EXISTS content_locations_is_published_idx ON content_locations (is_published);

-- If tables existed but columns are new, add them idempotently
DO $$ BEGIN
    ALTER TABLE content_locations ADD COLUMN is_deleted integer NOT NULL DEFAULT 0;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_locations ADD COLUMN deleted_at timestamp;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_locations ADD COLUMN deleted_by integer REFERENCES admin_users(id);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_locations ADD COLUMN is_published integer NOT NULL DEFAULT 1;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_locations ADD COLUMN published_at timestamp;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_locations ADD COLUMN published_by integer REFERENCES admin_users(id);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_locations ADD COLUMN schema_markup jsonb;
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE content_locations ADD COLUMN last_edited_by integer REFERENCES admin_users(id);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$;

-- Location FAQs table
CREATE TABLE IF NOT EXISTS location_faqs (
    id serial PRIMARY KEY,
    location_id integer NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    entity_type content_entity_type NOT NULL,
    entity_id integer NOT NULL,
    question text NOT NULL,
    answer text NOT NULL,
    question_en text,
    answer_en text,
    question_de text,
    answer_de text,
    category text,
    order_index integer NOT NULL DEFAULT 0,
    is_ai_generated integer NOT NULL DEFAULT 0,
    ai_prompt text,
    speakable_text text,
    speakable_question text,
    speakable_answer text,
    keywords json,
    is_published integer NOT NULL DEFAULT 1,
    reviewed_by integer REFERENCES admin_users(id),
    reviewed_at timestamp,
    created_at timestamp NOT NULL DEFAULT NOW(),
    updated_at timestamp NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS location_faqs_location_idx ON location_faqs (location_id);
CREATE INDEX IF NOT EXISTS location_faqs_entity_idx ON location_faqs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS location_faqs_category_idx ON location_faqs (category);
CREATE INDEX IF NOT EXISTS location_faqs_published_idx ON location_faqs (is_published);

-- Revision history table for content_locations
CREATE TABLE IF NOT EXISTS content_location_revisions (
    id serial PRIMARY KEY,
    content_location_id integer NOT NULL REFERENCES content_locations(id) ON DELETE CASCADE,
    revision_number integer NOT NULL DEFAULT 1,
    title_variant text,
    description_variant text,
    content_variant text,
    ai_generated_content text,
    canonical_url text,
    schema_markup jsonb,
    hreflang_overrides json,
    is_canonical integer DEFAULT 0,
    is_published integer DEFAULT 1,
    changed_by integer REFERENCES admin_users(id),
    changed_by_email text,
    change_summary text,
    created_at timestamp NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS content_location_revisions_cl_idx ON content_location_revisions (content_location_id);
CREATE INDEX IF NOT EXISTS content_location_revisions_changed_by_idx ON content_location_revisions (changed_by);
CREATE UNIQUE INDEX IF NOT EXISTS content_location_revisions_unique_idx ON content_location_revisions (content_location_id, revision_number);
