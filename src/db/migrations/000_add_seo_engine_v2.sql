-- Migration: Add SEO Engine v2 Tables
-- Phase: Pre-deployment (safe, additive only)
-- Created: 2026-05-19

-- Table: seo_engine_results
-- Stores comparison between old and new engine results
CREATE TABLE IF NOT EXISTS seo_engine_results (
    id SERIAL PRIMARY KEY,
    content_type VARCHAR(50) NOT NULL,
    content_id INTEGER NOT NULL,
    old_score INTEGER,
    new_score INTEGER,
    score_diff DECIMAL(5,2),
    old_issues JSONB DEFAULT '{}',
    new_issues JSONB DEFAULT '{}',
    divergence_detected BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_seo_results_comparison 
    ON seo_engine_results(content_type, created_at) 
    WHERE divergence_detected = TRUE;

CREATE INDEX IF NOT EXISTS idx_seo_results_content 
    ON seo_engine_results(content_type, content_id);

CREATE INDEX IF NOT EXISTS idx_seo_results_date 
    ON seo_engine_results(created_at DESC);

-- Table: seo_learning_log
-- Tracks automated learning layer decisions
CREATE TABLE IF NOT EXISTS seo_learning_log (
    id SERIAL PRIMARY KEY,
    period VARCHAR(20) NOT NULL,
    action_type VARCHAR(50) NOT NULL,
    pattern_id VARCHAR(100),
    rule_id VARCHAR(100),
    content_type VARCHAR(50),
    before_value JSONB,
    proposed_value JSONB,
    after_value JSONB,
    explanation TEXT,
    evidence JSONB,
    applied_by VARCHAR(50) DEFAULT 'system',
    confidence INTEGER,
    approved_by VARCHAR(100),
    approval_timestamp TIMESTAMP,
    can_rollback BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_seo_learning_period 
    ON seo_learning_log(period);

CREATE INDEX IF NOT EXISTS idx_seo_learning_action 
    ON seo_learning_log(action_type, created_at DESC);

-- Table: feature_flag_state
-- Runtime feature flag overrides
CREATE TABLE IF NOT EXISTS feature_flag_state (
    id SERIAL PRIMARY KEY,
    flag_key VARCHAR(100) UNIQUE NOT NULL,
    flag_value JSONB NOT NULL,
    environment VARCHAR(50) DEFAULT 'production',
    updated_by VARCHAR(100),
    updated_at TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Seed default feature flags
INSERT INTO feature_flag_state (flag_key, flag_value) VALUES
    ('useNewSeoEngine', 'false'),
    ('useDecisionEngine', 'false'),
    ('seoEngineShadowMode', 'false'),
    ('useNewEngineProcedures', 'false'),
    ('useNewEngineNews', 'false'),
    ('useNewEngineStaff', 'false'),
    ('useSimplifiedSeoUi', 'false'),
    ('enableSeoLearning', 'false')
ON CONFLICT (flag_key) DO NOTHING;

-- Migration metadata
COMMENT ON TABLE seo_engine_results IS 'Shadow mode comparison between old and new SEO engines';
COMMENT ON TABLE seo_learning_log IS 'Audit log for automated learning layer decisions';
COMMENT ON TABLE feature_flag_state IS 'Runtime feature flag configuration';
