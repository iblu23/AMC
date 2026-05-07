-- Migration: SEO Quality Scoring Engine
-- Description: Schema for quality assessment storage and job queue

-- ============================================================================
-- QUALITY ASSESSMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS seo_quality_assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    url TEXT NOT NULL,
    procedure_slug TEXT NOT NULL,
    location_slug TEXT NOT NULL,
    locale TEXT NOT NULL DEFAULT 'pl',

    -- Scores
    overall_score INTEGER NOT NULL CHECK (overall_score >= 0 AND overall_score <= 100),
    tier TEXT NOT NULL CHECK (tier IN ('excellent', 'good', 'fair', 'poor', 'critical')),

    -- Recommendations
    indexing_recommendation TEXT NOT NULL CHECK (indexing_recommendation IN ('index', 'noindex', 'review')),
    crawl_priority TEXT NOT NULL CHECK (crawl_priority IN ('critical', 'high', 'normal', 'low', 'none')),

    -- Dimension scores (JSON for flexibility)
    dimension_scores JSONB NOT NULL DEFAULT '{}',

    -- Flags and metadata
    flags JSONB NOT NULL DEFAULT '[]',
    duplicate_risk JSONB NOT NULL DEFAULT '{"riskLevel": "none"}',

    -- Review status
    review_status TEXT NOT NULL DEFAULT 'auto_resolved' CHECK (review_status IN ('pending', 'in_review', 'approved', 'rejected', 'escalated', 'auto_resolved')),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    reviewed_by INTEGER REFERENCES admin_users(id),
    review_notes TEXT,
    review_decision TEXT CHECK (review_decision IN ('approve', 'reject', 'escalate', 'request_changes')),

    -- Processing metadata
    version TEXT NOT NULL DEFAULT '1.0.0',
    processing_time_ms INTEGER,
    ai_assisted BOOLEAN NOT NULL DEFAULT FALSE,
    ml_model_version TEXT,
    scorer_version TEXT NOT NULL DEFAULT '1.0.0',

    -- Timestamps
    assessed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

    -- Unique constraint per URL
    CONSTRAINT unique_url_assessment UNIQUE (url)
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_assessments_url ON seo_quality_assessments(url);
CREATE INDEX IF NOT EXISTS idx_assessments_score ON seo_quality_assessments(overall_score);
CREATE INDEX IF NOT EXISTS idx_assessments_tier ON seo_quality_assessments(tier);
CREATE INDEX IF NOT EXISTS idx_assessments_recommendation ON seo_quality_assessments(indexing_recommendation);
CREATE INDEX IF NOT EXISTS idx_assessments_review_status ON seo_quality_assessments(review_status);
CREATE INDEX IF NOT EXISTS idx_assessments_assessed_at ON seo_quality_assessments(assessed_at DESC);
CREATE INDEX IF NOT EXISTS idx_assessments_locale ON seo_quality_assessments(locale);
CREATE INDEX IF NOT EXISTS idx_assessments_procedure ON seo_quality_assessments(procedure_slug);
CREATE INDEX IF NOT EXISTS idx_assessments_location ON seo_quality_assessments(location_slug);

-- Composite index for filtered queries
CREATE INDEX IF NOT EXISTS idx_assessments_filtered ON seo_quality_assessments(tier, review_status, overall_score);

-- ============================================================================
-- SCORING JOB QUEUE
-- ============================================================================

CREATE TABLE IF NOT EXISTS seo_scoring_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    url TEXT NOT NULL,
    procedure_slug TEXT NOT NULL,
    location_slug TEXT NOT NULL,
    locale TEXT NOT NULL DEFAULT 'pl',

    -- Job status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'queued', 'processing', 'completed', 'failed', 'cancelled', 'retrying')),

    -- Priority (1-10, higher = more urgent)
    priority INTEGER NOT NULL DEFAULT 5 CHECK (priority >= 1 AND priority <= 10),

    -- Timing
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,

    -- Error handling
    error TEXT,
    retry_count INTEGER NOT NULL DEFAULT 0,
    max_retries INTEGER NOT NULL DEFAULT 3,

    -- References
    assessment_id UUID REFERENCES seo_quality_assessments(id) ON DELETE SET NULL,
    batch_id UUID REFERENCES seo_scoring_batches(id) ON DELETE SET NULL,

    -- Worker tracking
    worker_id TEXT,
    locked_until TIMESTAMP WITH TIME ZONE
);

-- Indexes for job queue
CREATE INDEX IF NOT EXISTS idx_jobs_status ON seo_scoring_jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_priority ON seo_scoring_jobs(priority DESC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_jobs_batch ON seo_scoring_jobs(batch_id);
CREATE INDEX IF NOT EXISTS idx_jobs_url ON seo_scoring_jobs(url);
CREATE INDEX IF NOT EXISTS idx_jobs_locked ON seo_scoring_jobs(locked_until) WHERE locked_until IS NOT NULL;

-- Partial index for pending/queued jobs (fast queue queries)
CREATE INDEX IF NOT EXISTS idx_jobs_queueable ON seo_scoring_jobs(status, priority DESC, created_at ASC)
    WHERE status IN ('pending', 'queued', 'retrying');

-- ============================================================================
-- SCORING BATCHES
-- ============================================================================

CREATE TABLE IF NOT EXISTS seo_scoring_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,

    -- Filters used to create batch
    filters JSONB NOT NULL DEFAULT '{}',

    -- Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'cancelled')),

    -- Progress
    total_urls INTEGER NOT NULL DEFAULT 0,
    processed_urls INTEGER NOT NULL DEFAULT 0,
    failed_urls INTEGER NOT NULL DEFAULT 0,

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,

    -- Creator
    created_by INTEGER REFERENCES admin_users(id)
);

CREATE INDEX IF NOT EXISTS idx_batches_status ON seo_scoring_batches(status);
CREATE INDEX IF NOT EXISTS idx_batches_created ON seo_scoring_batches(created_at DESC);

-- ============================================================================
-- EDITORIAL REVIEW QUEUE
-- ============================================================================

CREATE TABLE IF NOT EXISTS seo_editorial_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id UUID NOT NULL REFERENCES seo_quality_assessments(id) ON DELETE CASCADE,

    url TEXT NOT NULL,
    title TEXT NOT NULL,
    overall_score INTEGER NOT NULL,

    -- Flags snapshot
    flags JSONB NOT NULL DEFAULT '[]',

    -- Review workflow
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'approved', 'rejected', 'escalated')),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),

    -- Assignment
    assigned_to INTEGER REFERENCES admin_users(id),
    assigned_at TIMESTAMP WITH TIME ZONE,

    -- Review outcome
    reviewed_at TIMESTAMP WITH TIME ZONE,
    review_notes TEXT,
    review_decision TEXT CHECK (review_decision IN ('approve', 'reject', 'escalate', 'request_changes')),

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes for review queue
CREATE INDEX IF NOT EXISTS idx_reviews_status ON seo_editorial_reviews(status);
CREATE INDEX IF NOT EXISTS idx_reviews_assigned ON seo_editorial_reviews(assigned_to) WHERE assigned_to IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_reviews_priority ON seo_editorial_reviews(priority, created_at);
CREATE INDEX IF NOT EXISTS idx_reviews_assessment ON seo_editorial_reviews(assessment_id);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Update timestamps automatically
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_assessments_updated_at ON seo_quality_assessments;
CREATE TRIGGER update_assessments_updated_at
    BEFORE UPDATE ON seo_quality_assessments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_reviews_updated_at ON seo_editorial_reviews;
CREATE TRIGGER update_reviews_updated_at
    BEFORE UPDATE ON seo_editorial_reviews
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- VIEWS
-- ============================================================================

-- Quality dashboard summary view
CREATE OR REPLACE VIEW seo_quality_dashboard AS
SELECT
    COUNT(*) as total_assessed,
    COUNT(*) FILTER (WHERE tier = 'excellent') as excellent_count,
    COUNT(*) FILTER (WHERE tier = 'good') as good_count,
    COUNT(*) FILTER (WHERE tier = 'fair') as fair_count,
    COUNT(*) FILTER (WHERE tier = 'poor') as poor_count,
    COUNT(*) FILTER (WHERE tier = 'critical') as critical_count,
    ROUND(AVG(overall_score)::numeric, 1) as average_score,
    COUNT(*) FILTER (WHERE review_status = 'pending') as pending_reviews,
    COUNT(*) FILTER (WHERE assessed_at > NOW() - INTERVAL '24 hours') as assessed_24h
FROM seo_quality_assessments;

-- Queue depth view
CREATE OR REPLACE VIEW seo_scoring_queue_depth AS
SELECT
    COUNT(*) FILTER (WHERE status IN ('pending', 'queued')) as pending_jobs,
    COUNT(*) FILTER (WHERE status = 'processing') as processing_jobs,
    COUNT(*) FILTER (WHERE status = 'failed') as failed_jobs,
    COUNT(*) FILTER (WHERE status = 'completed' AND completed_at > NOW() - INTERVAL '1 hour') as completed_1h,
    AVG(EXTRACT(EPOCH FROM (completed_at - started_at))) FILTER (WHERE completed_at IS NOT NULL) as avg_processing_seconds
FROM seo_scoring_jobs;
