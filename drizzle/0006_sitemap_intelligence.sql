-- Migration: Sitemap Intelligence - Crawl Intelligence Platform
-- Description: Enterprise-grade sitemap management with health metrics

-- ============================================================================
-- SITEMAP SHARDS
-- ============================================================================

CREATE TABLE IF NOT EXISTS sitemap_shards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type TEXT NOT NULL CHECK (type IN ('local-seo', 'static', 'procedures', 'news', 'staff', 'gallery', 'international')),
    shard_number INTEGER NOT NULL,
    locale TEXT NOT NULL DEFAULT 'pl',

    -- File metadata
    filename TEXT NOT NULL,
    url TEXT NOT NULL,
    file_size_bytes INTEGER NOT NULL DEFAULT 0,
    url_count INTEGER NOT NULL DEFAULT 0,

    -- Generation info
    generated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    generated_by TEXT NOT NULL DEFAULT 'api' CHECK (generated_by IN ('manual', 'scheduled', 'auto', 'api')),
    generation_duration_ms INTEGER,

    -- Content hashes for diffing
    content_hash TEXT NOT NULL,
    previous_hash TEXT,

    -- Status
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'stale', 'regenerating', 'failed', 'deprecated')),
    last_validated_at TIMESTAMP WITH TIME ZONE,
    validation_errors TEXT[],

    -- Metrics (stored as JSON for flexibility)
    metrics JSONB NOT NULL DEFAULT '{}',

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

    -- Unique constraint per type/shard/locale
    CONSTRAINT unique_shard UNIQUE (type, shard_number, locale)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_sitemap_shards_type ON sitemap_shards(type);
CREATE INDEX IF NOT EXISTS idx_sitemap_shards_locale ON sitemap_shards(locale);
CREATE INDEX IF NOT EXISTS idx_sitemap_shards_status ON sitemap_shards(status);
CREATE INDEX IF NOT EXISTS idx_sitemap_shards_generated ON sitemap_shards(generated_at DESC);
CREATE INDEX IF NOT EXISTS idx_sitemap_shards_hash ON sitemap_shards(content_hash);

-- ============================================================================
-- SITEMAP URL ENTRIES
-- ============================================================================

CREATE TABLE IF NOT EXISTS sitemap_url_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    url TEXT NOT NULL UNIQUE,
    loc TEXT NOT NULL,

    -- Core sitemap fields
    lastmod TIMESTAMP WITH TIME ZONE,
    changefreq TEXT CHECK (changefreq IN ('always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never')),
    priority DECIMAL(3,2) CHECK (priority >= 0 AND priority <= 1),

    -- Alternate languages (hreflang)
    alternates JSONB DEFAULT '[]',

    -- Media
    images JSONB DEFAULT '[]',
    videos JSONB DEFAULT '[]',

    -- Shard assignment
    shard_id UUID REFERENCES sitemap_shards(id) ON DELETE SET NULL,
    shard_number INTEGER,

    -- Health status (stored as JSON)
    health JSONB DEFAULT '{}',
    index_status JSONB DEFAULT '{}',

    -- Content metadata
    content_title TEXT,
    content_description TEXT,
    word_count INTEGER,
    quality_score INTEGER,
    procedure_slug TEXT,
    location_slug TEXT,

    -- Timestamps
    first_seen_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    last_updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    last_crawled_at TIMESTAMP WITH TIME ZONE,
    last_indexed_at TIMESTAMP WITH TIME ZONE,

    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_sitemap_urls_shard ON sitemap_url_entries(shard_id);
CREATE INDEX IF NOT EXISTS idx_sitemap_urls_url ON sitemap_url_entries(url);
CREATE INDEX IF NOT EXISTS idx_sitemap_urls_lastmod ON sitemap_url_entries(lastmod);
CREATE INDEX IF NOT EXISTS idx_sitemap_urls_quality ON sitemap_url_entries(quality_score);
CREATE INDEX IF NOT EXISTS idx_sitemap_urls_procedure ON sitemap_url_entries(procedure_slug);
CREATE INDEX IF NOT EXISTS idx_sitemap_urls_location ON sitemap_url_entries(location_slug);
CREATE INDEX IF NOT EXISTS idx_sitemap_urls_updated ON sitemap_url_entries(last_updated_at);

-- Partial index for stale detection (URLs not updated in 90 days)
CREATE INDEX IF NOT EXISTS idx_sitemap_urls_stale ON sitemap_url_entries(lastmod)
    WHERE lastmod < NOW() - INTERVAL '90 days' OR lastmod IS NULL;

-- ============================================================================
-- SITEMAP DIFFS
-- ============================================================================

CREATE TABLE IF NOT EXISTS sitemap_diffs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shard_id UUID NOT NULL REFERENCES sitemap_shards(id) ON DELETE CASCADE,
    compared_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

    -- Hash references
    previous_hash TEXT NOT NULL,
    current_hash TEXT NOT NULL,

    -- URL changes (stored as JSON for flexibility)
    urls_added JSONB DEFAULT '[]',
    urls_removed JSONB DEFAULT '[]',
    urls_modified JSONB DEFAULT '[]',
    urls_unchanged_count INTEGER NOT NULL DEFAULT 0,

    -- Metrics changes
    metrics_delta JSONB DEFAULT '{}',

    -- Impact analysis
    impact JSONB DEFAULT '{}',

    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sitemap_diffs_shard ON sitemap_diffs(shard_id);
CREATE INDEX IF NOT EXISTS idx_sitemap_diffs_compared ON sitemap_diffs(compared_at DESC);

-- ============================================================================
-- STALE URL DETECTION
-- ============================================================================

CREATE TABLE IF NOT EXISTS sitemap_stale_detections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    url TEXT NOT NULL REFERENCES sitemap_url_entries(url) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('stale', 'orphan', 'thin', 'duplicate')),
    detected_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

    -- Detection criteria
    criteria JSONB NOT NULL DEFAULT '{}',

    -- Recommended action
    recommendation TEXT NOT NULL CHECK (recommendation IN ('refresh', 'noindex', 'remove', 'investigate')),
    auto_actionable BOOLEAN NOT NULL DEFAULT false,

    -- History
    first_detected_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    detection_count INTEGER NOT NULL DEFAULT 1,
    last_action TEXT,

    -- Resolution
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by INTEGER REFERENCES admin_users(id),
    resolution_notes TEXT,

    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

    CONSTRAINT unique_stale_url_type UNIQUE (url, type)
);

CREATE INDEX IF NOT EXISTS idx_sitemap_stale_url ON sitemap_stale_detections(url);
CREATE INDEX IF NOT EXISTS idx_sitemap_stale_type ON sitemap_stale_detections(type);
CREATE INDEX IF NOT EXISTS idx_sitemap_stale_resolved ON sitemap_stale_detections(resolved_at) WHERE resolved_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_sitemap_stale_detected ON sitemap_stale_detections(detected_at DESC);

-- ============================================================================
-- REGENERATION JOBS
-- ============================================================================

CREATE TABLE IF NOT EXISTS sitemap_regeneration_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type TEXT NOT NULL CHECK (type IN ('full', 'partial', 'incremental')),

    -- Scope (stored as JSON)
    scope JSONB NOT NULL DEFAULT '{}',

    -- Status
    status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'completed', 'failed', 'cancelled')),
    progress JSONB DEFAULT '{}',

    -- Options
    options JSONB DEFAULT '{}',

    -- Results
    results JSONB,

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_by INTEGER REFERENCES admin_users(id)
);

CREATE INDEX IF NOT EXISTS idx_sitemap_jobs_status ON sitemap_regeneration_jobs(status);
CREATE INDEX IF NOT EXISTS idx_sitemap_jobs_created ON sitemap_regeneration_jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sitemap_jobs_running ON sitemap_regeneration_jobs(status) WHERE status IN ('queued', 'running');

-- ============================================================================
-- SITEMAP ANOMALIES
-- ============================================================================

CREATE TABLE IF NOT EXISTS sitemap_anomalies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type TEXT NOT NULL CHECK (type IN ('spike', 'drop', 'pattern', 'outlier')),
    category TEXT NOT NULL CHECK (category IN ('url_count', 'index_rate', 'freshness', 'errors', 'duplicates')),
    severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'critical')),

    description TEXT NOT NULL,
    affected_urls INTEGER NOT NULL DEFAULT 0,
    detected_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

    value DECIMAL(10,2),
    baseline DECIMAL(10,2),
    deviation DECIMAL(5,2), -- percentage

    -- Related shard(s)
    shard_ids UUID[],

    -- Acknowledgment
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    acknowledged_by INTEGER REFERENCES admin_users(id),
    notes TEXT,

    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sitemap_anomalies_category ON sitemap_anomalies(category);
CREATE INDEX IF NOT EXISTS idx_sitemap_anomalies_severity ON sitemap_anomalies(severity);
CREATE INDEX IF NOT EXISTS idx_sitemap_anomalies_detected ON sitemap_anomalies(detected_at DESC);
CREATE INDEX IF NOT EXISTS idx_sitemap_anomalies_unacknowledged ON sitemap_anomalies(acknowledged_at) WHERE acknowledged_at IS NULL;

-- ============================================================================
-- SITEMAP HEALTH METRICS (time-series)
-- ============================================================================

CREATE TABLE IF NOT EXISTS sitemap_health_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shard_id UUID REFERENCES sitemap_shards(id) ON DELETE CASCADE,

    -- Overall health
    overall TEXT CHECK (overall IN ('excellent', 'good', 'fair', 'poor', 'critical')),
    score INTEGER CHECK (score >= 0 AND score <= 100),

    -- Metrics snapshot
    total_urls INTEGER,
    indexable_urls INTEGER,
    indexed_urls INTEGER,
    coverage DECIMAL(5,2),

    -- Quality breakdown
    by_health JSONB DEFAULT '{}',
    exclusions JSONB DEFAULT '{}',
    crawl_stats JSONB DEFAULT '{}',
    freshness JSONB DEFAULT '{}',

    -- Timestamp (for time-series)
    recorded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sitemap_health_shard ON sitemap_health_metrics(shard_id);
CREATE INDEX IF NOT EXISTS idx_sitemap_health_recorded ON sitemap_health_metrics(recorded_at DESC);

-- ============================================================================
-- VIEWS
-- ============================================================================

-- Sitemap dashboard summary
CREATE OR REPLACE VIEW sitemap_dashboard_summary AS
SELECT
    -- Overall stats
    (SELECT COUNT(*) FROM sitemap_shards WHERE status != 'deprecated') as total_shards,
    (SELECT COUNT(*) FROM sitemap_url_entries) as total_urls,
    (SELECT COUNT(*) FROM sitemap_url_entries WHERE (index_status->>'indexable')::boolean = true) as total_indexable,

    -- Health score (average of latest metrics)
    COALESCE((SELECT AVG(score) FROM sitemap_health_metrics WHERE recorded_at > NOW() - INTERVAL '24 hours'), 0) as health_score,

    -- By type
    (SELECT jsonb_object_agg(type, jsonb_build_object('shards', cnt, 'urls', 0))
     FROM (SELECT type, COUNT(*) as cnt FROM sitemap_shards WHERE status != 'deprecated' GROUP BY type) t) as by_type,

    -- By locale
    (SELECT jsonb_object_agg(locale, jsonb_build_object('shards', cnt, 'urls', 0, 'hreflang_completeness', 0))
     FROM (SELECT locale, COUNT(*) as cnt FROM sitemap_shards WHERE status != 'deprecated' GROUP BY locale) t) as by_locale,

    -- Issues
    (SELECT COUNT(*) FROM sitemap_shards WHERE status = 'stale') as stale_shards,
    (SELECT COUNT(*) FROM sitemap_shards WHERE status = 'failed') as failed_shards,
    (SELECT COUNT(*) FROM sitemap_stale_detections WHERE type = 'orphan' AND resolved_at IS NULL) as orphaned_urls,
    (SELECT COUNT(*) FROM sitemap_url_entries WHERE (index_status->>'indexable')::boolean = false) as excluded_urls,
    (SELECT COUNT(*) FROM sitemap_anomalies WHERE acknowledged_at IS NULL) as anomalies,

    -- Recent activity
    (SELECT MAX(generated_at) FROM sitemap_shards) as last_regeneration,
    (SELECT MAX(last_validated_at) FROM sitemap_shards) as last_validation,
    (SELECT COUNT(*) FROM sitemap_regeneration_jobs WHERE status IN ('queued', 'running')) as pending_jobs;

-- Stale URL detection view
CREATE OR REPLACE VIEW sitemap_stale_url_report AS
SELECT
    url,
    type,
    detected_at,
    criteria,
    recommendation,
    detection_count,
    CASE
        WHEN type = 'stale' THEN 'Not updated in ' || COALESCE(criteria->>'lastModifiedDays', 'unknown') || ' days'
        WHEN type = 'orphan' THEN 'No internal links pointing to this URL'
        WHEN type = 'thin' THEN 'Low word count or quality score'
        WHEN type = 'duplicate' THEN 'Duplicate of ' || COALESCE(criteria->>'duplicateOf', 'another URL')
        ELSE 'Unknown issue'
    END as description
FROM sitemap_stale_detections
WHERE resolved_at IS NULL
ORDER BY detected_at DESC;

-- Shard health view
CREATE OR REPLACE VIEW sitemap_shard_health AS
SELECT
    s.id,
    s.type,
    s.shard_number,
    s.locale,
    s.status,
    s.url_count,
    s.file_size_bytes,
    s.generated_at,

    -- Calculate health score from metrics
    COALESCE((s.metrics->>'healthScore')::int, 0) as health_score,

    -- Key metrics
    COALESCE((s.metrics->>'excludedUrls')::int, 0) as excluded_urls,
    COALESCE((s.metrics->>'orphanedUrls')::int, 0) as orphaned_urls,
    COALESCE((s.metrics->>'staleUrls')::int, 0) as stale_urls,
    COALESCE((s.metrics->>'thinContentUrls')::int, 0) as thin_content_urls,
    COALESCE((s.metrics->>'canonicalConflicts')::int, 0) as canonical_conflicts,

    -- Age
    EXTRACT(EPOCH FROM (NOW() - s.generated_at))/3600 as age_hours

FROM sitemap_shards s
WHERE s.status != 'deprecated';

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Update timestamps
CREATE OR REPLACE FUNCTION update_sitemap_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_shards_updated_at ON sitemap_shards;
CREATE TRIGGER update_shards_updated_at
    BEFORE UPDATE ON sitemap_shards
    FOR EACH ROW
    EXECUTE FUNCTION update_sitemap_updated_at();

DROP TRIGGER IF EXISTS update_urls_updated_at ON sitemap_url_entries;
CREATE TRIGGER update_urls_updated_at
    BEFORE UPDATE ON sitemap_url_entries
    FOR EACH ROW
    EXECUTE FUNCTION update_sitemap_updated_at();

DROP TRIGGER IF EXISTS update_stale_updated_at ON sitemap_stale_detections;
CREATE TRIGGER update_stale_updated_at
    BEFORE UPDATE ON sitemap_stale_detections
    FOR EACH ROW
    EXECUTE FUNCTION update_sitemap_updated_at();

-- Auto-increment detection count
CREATE OR REPLACE FUNCTION increment_stale_detection_count()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.detection_count IS NOT NULL THEN
        NEW.detection_count = OLD.detection_count + 1;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS trigger_increment_detection ON sitemap_stale_detections;
CREATE TRIGGER trigger_increment_detection
    BEFORE UPDATE ON sitemap_stale_detections
    FOR EACH ROW
    WHEN (OLD.detected_at IS DISTINCT FROM NEW.detected_at)
    EXECUTE FUNCTION increment_stale_detection_count();
