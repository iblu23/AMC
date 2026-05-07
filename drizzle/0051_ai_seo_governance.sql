-- AI SEO Governance Layer - Phase 5
-- Immutable generation history, content diffs, hallucination flags, approvals

-- AI Generation History — immutable audit trail
CREATE TABLE IF NOT EXISTS ai_generation_history (
    id SERIAL PRIMARY KEY,
    entity_type content_entity_type NOT NULL,
    entity_id INTEGER NOT NULL,
    generation_version INTEGER NOT NULL,
    prompt_version TEXT NOT NULL,
    model_version TEXT NOT NULL,
    input_prompt TEXT NOT NULL,
    input_context JSONB,
    generated_content TEXT NOT NULL,
    generated_fields JSONB NOT NULL,
    trust_score INTEGER,
    hallucination_risk_level TEXT,
    hallucination_flags JSONB,
    processing_time_ms INTEGER,
    tokens_used INTEGER,
    temperature DECIMAL(3,2),
    approval_status TEXT DEFAULT 'pending',
    medical_review_status TEXT,
    medical_reviewer_id INTEGER REFERENCES staff(id) ON DELETE SET NULL,
    medical_reviewed_at TIMESTAMP,
    approved_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    approved_at TIMESTAMP,
    approval_notes TEXT,
    is_active INTEGER DEFAULT 1 NOT NULL,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS ai_gen_history_entity_idx ON ai_generation_history(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS ai_gen_history_version_idx ON ai_generation_history(entity_type, entity_id, generation_version);
CREATE INDEX IF NOT EXISTS ai_gen_history_approval_idx ON ai_generation_history(approval_status);
CREATE INDEX IF NOT EXISTS ai_gen_history_medical_idx ON ai_generation_history(medical_review_status);
CREATE INDEX IF NOT EXISTS ai_gen_history_active_idx ON ai_generation_history(is_active);
CREATE INDEX IF NOT EXISTS ai_gen_history_created_idx ON ai_generation_history(created_at);

-- AI Content Diffs
CREATE TABLE IF NOT EXISTS ai_content_diffs (
    id SERIAL PRIMARY KEY,
    from_generation_id INTEGER REFERENCES ai_generation_history(id) ON DELETE CASCADE NOT NULL,
    to_generation_id INTEGER REFERENCES ai_generation_history(id) ON DELETE CASCADE NOT NULL,
    field_diffs JSONB NOT NULL,
    overall_change_type TEXT,
    change_summary TEXT,
    similarity_score DECIMAL(5,2),
    fields_changed INTEGER DEFAULT 0 NOT NULL,
    diff_trigger TEXT,
    triggered_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    trigger_reason TEXT,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS ai_content_diffs_from_idx ON ai_content_diffs(from_generation_id);
CREATE INDEX IF NOT EXISTS ai_content_diffs_to_idx ON ai_content_diffs(to_generation_id);
CREATE INDEX IF NOT EXISTS ai_content_diffs_trigger_idx ON ai_content_diffs(diff_trigger);

-- AI Hallucination Flags
CREATE TABLE IF NOT EXISTS ai_hallucination_flags (
    id SERIAL PRIMARY KEY,
    generation_id INTEGER REFERENCES ai_generation_history(id) ON DELETE CASCADE NOT NULL,
    risk_level TEXT NOT NULL,
    risk_score INTEGER NOT NULL,
    flagged_fields JSONB NOT NULL,
    risk_factors JSONB,
    validation_status TEXT DEFAULT 'pending',
    validated_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    validated_at TIMESTAMP,
    validation_notes TEXT,
    resolution TEXT,
    resolution_notes TEXT,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS ai_hallucination_flags_gen_idx ON ai_hallucination_flags(generation_id);
CREATE INDEX IF NOT EXISTS ai_hallucination_flags_risk_idx ON ai_hallucination_flags(risk_level);
CREATE INDEX IF NOT EXISTS ai_hallucination_flags_status_idx ON ai_hallucination_flags(validation_status);

-- AI Approvals
CREATE TABLE IF NOT EXISTS ai_approvals (
    id SERIAL PRIMARY KEY,
    generation_id INTEGER REFERENCES ai_generation_history(id) ON DELETE CASCADE NOT NULL,
    stage TEXT NOT NULL,
    status TEXT DEFAULT 'pending' NOT NULL,
    approver_id INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    approver_role TEXT,
    decision TEXT,
    comments TEXT,
    requested_at TIMESTAMP,
    responded_at TIMESTAMP,
    medical_reviewer_id INTEGER REFERENCES staff(id) ON DELETE SET NULL,
    medical_credentials TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS ai_approvals_gen_idx ON ai_approvals(generation_id);
CREATE INDEX IF NOT EXISTS ai_approvals_stage_idx ON ai_approvals(stage);
CREATE INDEX IF NOT EXISTS ai_approvals_status_idx ON ai_approvals(status);
CREATE INDEX IF NOT EXISTS ai_approvals_approver_idx ON ai_approvals(approver_id);

-- AI Prompt Templates
CREATE TABLE IF NOT EXISTS ai_prompt_templates (
    id SERIAL PRIMARY KEY,
    template_name TEXT NOT NULL,
    template_version TEXT NOT NULL,
    entity_type content_entity_type NOT NULL,
    system_prompt TEXT NOT NULL,
    user_prompt_template TEXT NOT NULL,
    model_name TEXT NOT NULL,
    temperature DECIMAL(3,2) DEFAULT 0.1,
    max_tokens INTEGER DEFAULT 2048,
    validation_rules JSONB,
    is_active INTEGER DEFAULT 1 NOT NULL,
    is_default INTEGER DEFAULT 0 NOT NULL,
    description TEXT,
    created_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP DEFAULT NOW() NOT NULL,
    UNIQUE(template_name, template_version)
);

CREATE INDEX IF NOT EXISTS ai_prompt_templates_entity_idx ON ai_prompt_templates(entity_type);
CREATE INDEX IF NOT EXISTS ai_prompt_templates_active_idx ON ai_prompt_templates(is_active);

-- Seed default prompt templates
INSERT INTO ai_prompt_templates (template_name, template_version, entity_type, system_prompt, user_prompt_template, model_name, temperature, max_tokens, is_active, is_default, description)
VALUES
    ('procedure-generation', '1.0.0', 'procedure',
     'You are a senior medical copywriter for a luxury plastic surgery clinic (Art Medical Center, Szczecin, Poland). Generate medically responsible content following strict guidelines.',
     'Generate procedure content for: {{procedureName}}. Language: {{language}}. Category: {{category}}.',
     'meta-llama-3.1-70b-instruct', 0.1, 4096, 1, 1, 'Default procedure generation template'),
    ('staff-generation', '1.0.0', 'staff',
     'You are a data extraction assistant for a luxury medical clinic. Extract structured data from text.',
     'Extract staff data from: {{text}}. Language: {{language}}.',
     'meta-llama-3.1-70b-instruct', 0.1, 2048, 1, 1, 'Default staff data extraction template'),
    ('news-generation', '1.0.0', 'news',
     'You are a medical content writer for a luxury clinic. Create engaging, accurate news content.',
     'Generate news article from: {{text}}. Language: {{language}}.',
     'meta-llama-3.1-70b-instruct', 0.1, 2048, 1, 1, 'Default news generation template'),
    ('service-generation', '1.0.0', 'service',
     'You are a medical service description writer. Create clear, accurate service descriptions.',
     'Generate service description from: {{text}}. Language: {{language}}.',
     'meta-llama-3.1-70b-instruct', 0.1, 2048, 1, 1, 'Default service generation template')
ON CONFLICT (template_name, template_version) DO NOTHING;
