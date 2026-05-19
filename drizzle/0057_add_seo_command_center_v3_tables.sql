-- Migration: SEO Command Center v3 - Unified Schema & Hreflang Management
-- Description: Adds tables for centralized JSON-LD schema registry and hreflang configuration
-- Created: 2026-05-19

-- ============================================================================
-- JSON-LD Schema Registry Table
-- ============================================================================
-- Centralized repository for all JSON-LD structured data schemas

CREATE TABLE IF NOT EXISTS json_ld_schemas (
    id SERIAL PRIMARY KEY,
    page_key TEXT NOT NULL,
    locale TEXT NOT NULL DEFAULT 'pl',
    schema_type TEXT NOT NULL,
    name TEXT NOT NULL,
    json_ld JSONB NOT NULL DEFAULT '{}',
    raw_json TEXT NOT NULL DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 1,
    priority INTEGER NOT NULL DEFAULT 0,
    auto_generate INTEGER NOT NULL DEFAULT 0,
    ai_generated INTEGER NOT NULL DEFAULT 0,
    validated INTEGER NOT NULL DEFAULT 0,
    validation_errors JSONB,
    parent_schema_id INTEGER REFERENCES json_ld_schemas(id) ON DELETE SET NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_by INTEGER
);

-- Indexes for JSON-LD Schemas
CREATE INDEX IF NOT EXISTS json_ld_schemas_page_key_idx ON json_ld_schemas(page_key);
CREATE INDEX IF NOT EXISTS json_ld_schemas_locale_idx ON json_ld_schemas(locale);
CREATE INDEX IF NOT EXISTS json_ld_schemas_page_locale_idx ON json_ld_schemas(page_key, locale);
CREATE INDEX IF NOT EXISTS json_ld_schemas_type_idx ON json_ld_schemas(schema_type);
CREATE INDEX IF NOT EXISTS json_ld_schemas_active_idx ON json_ld_schemas(is_active);
CREATE INDEX IF NOT EXISTS json_ld_schemas_priority_idx ON json_ld_schemas(priority);
CREATE UNIQUE INDEX IF NOT EXISTS json_ld_schemas_page_locale_name_idx ON json_ld_schemas(page_key, locale, name);

-- ============================================================================
-- Hreflang Configuration Table
-- ============================================================================
-- Centralized hreflang alternate link management

CREATE TABLE IF NOT EXISTS hreflang_configs (
    id SERIAL PRIMARY KEY,
    page_key TEXT NOT NULL,
    locale TEXT NOT NULL DEFAULT 'pl',
    url TEXT NOT NULL,
    is_canonical INTEGER NOT NULL DEFAULT 0,
    is_x_default INTEGER NOT NULL DEFAULT 0,
    alternate_locales JSONB NOT NULL DEFAULT '[]',
    overrides JSONB DEFAULT '{}',
    auto_generated INTEGER NOT NULL DEFAULT 0,
    validated INTEGER NOT NULL DEFAULT 0,
    last_validated_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes for Hreflang Configs
CREATE INDEX IF NOT EXISTS hreflang_configs_page_key_idx ON hreflang_configs(page_key);
CREATE INDEX IF NOT EXISTS hreflang_configs_locale_idx ON hreflang_configs(locale);
CREATE UNIQUE INDEX IF NOT EXISTS hreflang_configs_page_locale_unique_idx ON hreflang_configs(page_key, locale);
CREATE INDEX IF NOT EXISTS hreflang_configs_canonical_idx ON hreflang_configs(is_canonical);
CREATE INDEX IF NOT EXISTS hreflang_configs_xdefault_idx ON hreflang_configs(is_x_default);

-- ============================================================================
-- Unified SEO Overrides Extension (Add columns to existing table)
-- ============================================================================
-- Adding new columns to page_seo_overrides for unified metadata management

DO $$
BEGIN
    -- Add geographic metadata columns if they don't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'page_seo_overrides' AND column_name = 'geo_region') THEN
        ALTER TABLE page_seo_overrides ADD COLUMN geo_region TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'page_seo_overrides' AND column_name = 'geo_placename') THEN
        ALTER TABLE page_seo_overrides ADD COLUMN geo_placename TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'page_seo_overrides' AND column_name = 'geo_position') THEN
        ALTER TABLE page_seo_overrides ADD COLUMN geo_position TEXT;
    END IF;
    
    -- Add local business metadata column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'page_seo_overrides' AND column_name = 'local_business_data') THEN
        ALTER TABLE page_seo_overrides ADD COLUMN local_business_data JSONB;
    END IF;
    
    -- Add schema IDs array for linking to json_ld_schemas
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'page_seo_overrides' AND column_name = 'schema_ids') THEN
        ALTER TABLE page_seo_overrides ADD COLUMN schema_ids JSONB DEFAULT '[]';
    END IF;
    
    -- Add hreflang configuration ID
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'page_seo_overrides' AND column_name = 'hreflang_config_id') THEN
        ALTER TABLE page_seo_overrides ADD COLUMN hreflang_config_id TEXT;
    END IF;
    
    -- Add settings flags
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'page_seo_overrides' AND column_name = 'speakable_enabled') THEN
        ALTER TABLE page_seo_overrides ADD COLUMN speakable_enabled INTEGER NOT NULL DEFAULT 1;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'page_seo_overrides' AND column_name = 'amp_enabled') THEN
        ALTER TABLE page_seo_overrides ADD COLUMN amp_enabled INTEGER NOT NULL DEFAULT 0;
    END IF;
    
    -- Add AI generation tracking
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'page_seo_overrides' AND column_name = 'ai_generated') THEN
        ALTER TABLE page_seo_overrides ADD COLUMN ai_generated INTEGER NOT NULL DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'page_seo_overrides' AND column_name = 'ai_prompt') THEN
        ALTER TABLE page_seo_overrides ADD COLUMN ai_prompt TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'page_seo_overrides' AND column_name = 'last_ai_generated_at') THEN
        ALTER TABLE page_seo_overrides ADD COLUMN last_ai_generated_at TIMESTAMP;
    END IF;
    
    -- Add validation data
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'page_seo_overrides' AND column_name = 'validation_errors') THEN
        ALTER TABLE page_seo_overrides ADD COLUMN validation_errors JSONB DEFAULT '[]';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'page_seo_overrides' AND column_name = 'warnings') THEN
        ALTER TABLE page_seo_overrides ADD COLUMN warnings JSONB DEFAULT '[]';
    END IF;
END $$;

-- ============================================================================
-- SEO Operation Log Table
-- ============================================================================
-- Audit trail for all SEO Command Center operations

CREATE TABLE IF NOT EXISTS seo_operation_log (
    id SERIAL PRIMARY KEY,
    operation_type TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT,
    page_key TEXT,
    locale TEXT,
    admin_id INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    admin_email TEXT,
    old_values JSONB,
    new_values JSONB,
    metadata JSONB,
    status TEXT NOT NULL DEFAULT 'success',
    error_message TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes for SEO Operation Log
CREATE INDEX IF NOT EXISTS seo_operation_log_type_idx ON seo_operation_log(operation_type);
CREATE INDEX IF NOT EXISTS seo_operation_log_entity_idx ON seo_operation_log(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS seo_operation_log_page_key_idx ON seo_operation_log(page_key);
CREATE INDEX IF NOT EXISTS seo_operation_log_admin_idx ON seo_operation_log(admin_id);
CREATE INDEX IF NOT EXISTS seo_operation_log_created_at_idx ON seo_operation_log(created_at);

-- ============================================================================
-- Schema Template Presets Table
-- ============================================================================
-- Pre-defined schema templates for quick application

CREATE TABLE IF NOT EXISTS schema_template_presets (
    id SERIAL PRIMARY KEY,
    template_id TEXT NOT NULL UNIQUE,
    schema_type TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL DEFAULT 'medical',
    properties JSONB NOT NULL DEFAULT '[]',
    template_json JSONB NOT NULL DEFAULT '{}',
    medical_guidelines JSONB,
    is_builtin INTEGER NOT NULL DEFAULT 1,
    is_active INTEGER NOT NULL DEFAULT 1,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes for Schema Template Presets
CREATE INDEX IF NOT EXISTS schema_template_presets_type_idx ON schema_template_presets(schema_type);
CREATE INDEX IF NOT EXISTS schema_template_presets_category_idx ON schema_template_presets(category);
CREATE INDEX IF NOT EXISTS schema_template_presets_active_idx ON schema_template_presets(is_active);

-- ============================================================================
-- Insert Default Schema Template Presets
-- ============================================================================

INSERT INTO schema_template_presets (template_id, schema_type, name, description, category, properties, template_json, medical_guidelines, is_builtin, order_index)
VALUES 
('medical-clinic-default', 'MedicalClinic', 'Medical Clinic (Default)', 'Standard medical clinic structured data with location, contact, and services.', 'medical', 
 '[{"name":"@context","type":"string","required":true,"description":"Schema.org context","example":"https://schema.org"},{"name":"@type","type":"string","required":true,"description":"Schema type","example":"MedicalClinic"},{"name":"name","type":"string","required":true,"description":"Clinic name"},{"name":"description","type":"string","required":true,"description":"Clinic description"},{"name":"url","type":"url","required":true,"description":"Website URL"},{"name":"telephone","type":"string","required":true,"description":"Phone number"},{"name":"address","type":"object","required":true,"description":"Postal address object"}]'::jsonb,
 '{"@context":"https://schema.org","@type":"MedicalClinic","@id":"{{siteUrl}}/#medicalclinic","name":"{{clinicName}}","description":"{{clinicDescription}}","url":"{{siteUrl}}","telephone":"{{phone}}","address":{"@type":"PostalAddress","streetAddress":"{{streetAddress}}","addressLocality":"{{city}}","addressRegion":"{{region}}","postalCode":"{{postalCode}}","addressCountry":"{{country}}"},"geo":{"@type":"GeoCoordinates","latitude":"{{latitude}}","longitude":"{{longitude}}"},"openingHoursSpecification":[{"@type":"OpeningHoursSpecification","dayOfWeek":["Monday","Tuesday","Wednesday","Thursday","Friday"],"opens":"09:00","closes":"19:00"}],"priceRange":"$$$"}'::jsonb,
 NULL, 1, 1)

ON CONFLICT (template_id) DO NOTHING;

INSERT INTO schema_template_presets (template_id, schema_type, name, description, category, properties, template_json, medical_guidelines, is_builtin, order_index)
VALUES 
('physician-profile', 'Physician', 'Physician Profile', 'Doctor/Medical professional structured data profile.', 'medical',
 '[{"name":"@context","type":"string","required":true,"description":"Schema.org context"},{"name":"@type","type":"string","required":true,"description":"Schema type","example":"Physician"},{"name":"name","type":"string","required":true,"description":"Doctor full name"},{"name":"jobTitle","type":"string","required":true,"description":"Professional title"},{"name":"description","type":"string","required":true,"description":"Professional bio"},{"name":"medicalSpecialty","type":"array","required":true,"description":"Medical specialties"}]'::jsonb,
 '{"@context":"https://schema.org","@type":"Physician","@id":"{{siteUrl}}/zespol/{{slug}}/#physician","name":"{{doctorName}}","jobTitle":"{{jobTitle}}","description":"{{bio}}","image":"{{imageUrl}}","url":"{{siteUrl}}/zespol/{{slug}}","medicalSpecialty":[{"@type":"MedicalSpecialty","name":"{{specialty1}}"}],"memberOf":[{"@type":"Organization","name":"ISAPS","url":"https://www.isaps.org"},{"@type":"Organization","name":"IPRAS","url":"https://www.ipras.org"}],"worksFor":{"@type":"MedicalClinic","@id":"{{siteUrl}}/#medicalclinic"}}'::jsonb,
 '["Include NPI number if available","List board certifications","Reference professional medical societies"]'::jsonb,
 1, 2)

ON CONFLICT (template_id) DO NOTHING;

INSERT INTO schema_template_presets (template_id, schema_type, name, description, category, properties, template_json, medical_guidelines, is_builtin, order_index)
VALUES 
('medical-procedure', 'MedicalProcedure', 'Medical Procedure', 'Structured data for medical/aesthetic procedures with pricing.', 'medical',
 '[{"name":"@context","type":"string","required":true,"description":"Schema.org context"},{"name":"@type","type":"string","required":true,"description":"Schema type"},{"name":"name","type":"string","required":true,"description":"Procedure name"},{"name":"description","type":"string","required":true,"description":"Procedure description"},{"name":"image","type":"url","required":false,"description":"Procedure image"},{"name":"offers","type":"object","required":false,"description":"Pricing offers"}]'::jsonb,
 '{"@context":"https://schema.org","@type":"MedicalProcedure","@id":"{{siteUrl}}/zabiegi/{{slug}}/#procedure","name":"{{procedureName}}","description":"{{description}}","image":"{{imageUrl}}","url":"{{siteUrl}}/zabiegi/{{slug}}","procedureType":"{{procedureType}}","preparation":{"@type":"HowTo","name":"Preparation for {{procedureName}}","step":[]},"followup":{"@type":"MedicalTherapy","name":"Post-procedure care"},"offers":{"@type":"Offer","price":"{{price}}","priceCurrency":"PLN","availability":"https://schema.org/InStock"},"performer":{"@type":"Physician","@id":"{{siteUrl}}/zespol/{{doctorSlug}}/#physician"},"medicalSpecialty":{"@type":"MedicalSpecialty","name":"Plastic Surgery"}}'::jsonb,
 '["Must include qualified medical disclaimer","Price should include currency","Reference performing physician"]'::jsonb,
 1, 3)

ON CONFLICT (template_id) DO NOTHING;

INSERT INTO schema_template_presets (template_id, schema_type, name, description, category, properties, template_json, medical_guidelines, is_builtin, order_index)
VALUES 
('faq-page', 'FAQPage', 'FAQ Page', 'FAQ schema with speakable properties for voice search.', 'content',
 '[{"name":"@context","type":"string","required":true,"description":"Schema.org context"},{"name":"@type","type":"string","required":true,"description":"Schema type"},{"name":"mainEntity","type":"array","required":true,"description":"FAQ items"}]'::jsonb,
 '{"@context":"https://schema.org","@type":"FAQPage","@id":"{{siteUrl}}/{{pagePath}}/#faq","mainEntity":[{"@type":"Question","name":"{{question1}}","acceptedAnswer":{"@type":"Answer","text":"{{answer1}}"},"speakable":{"@type":"SpeakableSpecification","cssSelector":[".faq-question-1",".faq-answer-1"]}}]}'::jsonb,
 NULL, 1, 4)

ON CONFLICT (template_id) DO NOTHING;

INSERT INTO schema_template_presets (template_id, schema_type, name, description, category, properties, template_json, medical_guidelines, is_builtin, order_index)
VALUES 
('breadcrumb-list', 'BreadcrumbList', 'Breadcrumb Navigation', 'BreadcrumbList schema for navigation path.', 'content',
 '[{"name":"@context","type":"string","required":true,"description":"Schema.org context"},{"name":"@type","type":"string","required":true,"description":"Schema type"},{"name":"itemListElement","type":"array","required":true,"description":"Breadcrumb items"}]'::jsonb,
 '{"@context":"https://schema.org","@type":"BreadcrumbList","@id":"{{siteUrl}}{{pagePath}}/#breadcrumbs","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":"{{siteUrl}}"},{"@type":"ListItem","position":2,"name":"{{parentName}}","item":"{{siteUrl}}{{parentPath}}"},{"@type":"ListItem","position":3,"name":"{{currentName}}","item":"{{siteUrl}}{{currentPath}}"}]}'::jsonb,
 NULL, 1, 5)

ON CONFLICT (template_id) DO NOTHING;

INSERT INTO schema_template_presets (template_id, schema_type, name, description, category, properties, template_json, medical_guidelines, is_builtin, order_index)
VALUES 
('news-article', 'NewsArticle', 'News Article', 'News article with author, date, and medical review.', 'content',
 '[{"name":"@context","type":"string","required":true,"description":"Schema.org context"},{"name":"@type","type":"string","required":true,"description":"Schema type"},{"name":"headline","type":"string","required":true,"description":"Article headline"},{"name":"author","type":"object","required":true,"description":"Article author"},{"name":"datePublished","type":"datetime","required":true,"description":"Publication date"},{"name":"image","type":"url","required":true,"description":"Featured image"}]'::jsonb,
 '{"@context":"https://schema.org","@type":"NewsArticle","@id":"{{siteUrl}}/aktualnosci/{{slug}}/#article","headline":"{{title}}","description":"{{excerpt}}","image":"{{imageUrl}}","datePublished":"{{publishedAt}}","dateModified":"{{updatedAt}}","author":{"@type":"Person","name":"{{authorName}}","url":"{{siteUrl}}/zespol/{{authorSlug}}"},"publisher":{"@type":"MedicalClinic","@id":"{{siteUrl}}/#medicalclinic"},"medicallyReviewedBy":{"@type":"Physician","@id":"{{siteUrl}}/zespol/{{reviewerSlug}}/#physician"},"speakable":{"@type":"SpeakableSpecification","cssSelector":["article",".article-body"]}}'::jsonb,
 NULL, 1, 6)

ON CONFLICT (template_id) DO NOTHING;

-- ============================================================================
-- Comments for Documentation
-- ============================================================================

COMMENT ON TABLE json_ld_schemas IS 'Centralized JSON-LD structured data registry for the SEO Command Center v3';
COMMENT ON TABLE hreflang_configs IS 'Hreflang alternate link configuration for multilingual SEO';
COMMENT ON TABLE seo_operation_log IS 'Audit trail for all SEO Command Center operations';
COMMENT ON TABLE schema_template_presets IS 'Pre-defined schema templates for quick application';
