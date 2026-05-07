-- Migration: SEO Index Governance System
-- Description: Enterprise-grade crawl/index control and rule engine

-- ============================================================================
-- GOVERNANCE RULES
-- ============================================================================

CREATE TABLE IF NOT EXISTS seo_governance_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    enabled BOOLEAN NOT NULL DEFAULT true,
    priority INTEGER NOT NULL DEFAULT 50 CHECK (priority >= 1 AND priority <= 100),

    -- Rule definition
    conditions JSONB NOT NULL DEFAULT '{}',
    actions JSONB NOT NULL DEFAULT '[]',
    scope JSONB NOT NULL DEFAULT '{}',
    schedule JSONB,

    -- Metadata
    created_by INTEGER REFERENCES admin_users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    version INTEGER NOT NULL DEFAULT 1,
    tags TEXT[] DEFAULT '{}',

    -- Soft delete
    deleted_at TIMESTAMP WITH TIME ZONE,
    deleted_by INTEGER REFERENCES admin_users(id)
);

-- Indexes for rule queries
CREATE INDEX IF NOT EXISTS idx_gov_rules_enabled ON seo_governance_rules(enabled) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_gov_rules_priority ON seo_governance_rules(priority DESC) WHERE enabled = true AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_gov_rules_tags ON seo_governance_rules USING GIN(tags);

-- ============================================================================
-- GOVERNANCE DECISIONS (Cached per URL)
-- ============================================================================

CREATE TABLE IF NOT EXISTS seo_governance_decisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    url TEXT NOT NULL UNIQUE,
    procedure_slug TEXT NOT NULL,
    location_slug TEXT NOT NULL,
    locale TEXT NOT NULL DEFAULT 'pl',

    -- Index decision
    index_tier TEXT NOT NULL CHECK (index_tier IN ('tier_1_critical', 'tier_2_important', 'tier_3_standard', 'tier_4_supplemental', 'tier_5_excluded')),
    robots_directive TEXT NOT NULL DEFAULT 'index,follow',
    index_reason TEXT,
    index_overridden BOOLEAN NOT NULL DEFAULT false,

    -- Crawl decision
    crawl_tier TEXT NOT NULL CHECK (crawl_tier IN ('crawl_critical', 'crawl_priority', 'crawl_standard', 'crawl_background', 'crawl_never')),
    crawl_frequency TEXT,
    crawl_budget_priority INTEGER CHECK (crawl_budget_priority >= 0 AND crawl_budget_priority <= 100),
    crawl_reason TEXT,

    -- Sitemap decision
    sitemap_include BOOLEAN NOT NULL DEFAULT true,
    sitemap_priority DECIMAL(2,1) CHECK (sitemap_priority >= 0 AND sitemap_priority <= 1),
    sitemap_changefreq TEXT CHECK (sitemap_changefreq IN ('always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never')),
    sitemap_reason TEXT,

    -- Canonical decision
    canonical_url TEXT,
    canonical_self_referencing BOOLEAN NOT NULL DEFAULT true,
    canonical_reason TEXT,

    -- Applied rules (JSON array of RuleEvaluationResult)
    applied_rules JSONB NOT NULL DEFAULT '[]',

    -- Conflicts
    conflicts JSONB NOT NULL DEFAULT '[]',
    warnings TEXT[] DEFAULT '{}',

    -- Quality snapshot (for reference)
    quality_score INTEGER,
    quality_tier TEXT,

    -- Timestamps
    computed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes for decision queries
CREATE INDEX IF NOT EXISTS idx_gov_decisions_url ON seo_governance_decisions(url);
CREATE INDEX IF NOT EXISTS idx_gov_decisions_tier ON seo_governance_decisions(index_tier);
CREATE INDEX IF NOT EXISTS idx_gov_decisions_crawl ON seo_governance_decisions(crawl_tier);
CREATE INDEX IF NOT EXISTS idx_gov_decisions_sitemap ON seo_governance_decisions(sitemap_include);
CREATE INDEX IF NOT EXISTS idx_gov_decisions_expires ON seo_governance_decisions(expires_at);
CREATE INDEX IF NOT EXISTS idx_gov_decisions_computed ON seo_governance_decisions(computed_at DESC);
CREATE INDEX IF NOT EXISTS idx_gov_decisions_procedure ON seo_governance_decisions(procedure_slug);
CREATE INDEX IF NOT EXISTS idx_gov_decisions_location ON seo_governance_decisions(location_slug);

-- Partial index for expired decisions (cleanup)
CREATE INDEX IF NOT EXISTS idx_gov_decisions_expired ON seo_governance_decisions(expires_at)
    WHERE expires_at < NOW();

-- ============================================================================
-- GOVERNANCE CONFLICTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS seo_governance_conflicts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conflict_type TEXT NOT NULL CHECK (conflict_type IN ('index_noindex', 'canonical_mismatch', 'tier_override', 'crawl_block_index')),
    severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
    description TEXT NOT NULL,

    -- Conflicting state
    url TEXT,
    conflicting_rules UUID[] DEFAULT '{}',
    suggested_resolution TEXT,
    auto_resolvable BOOLEAN NOT NULL DEFAULT false,

    -- Resolution tracking
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by INTEGER REFERENCES admin_users(id),
    resolution_action TEXT,
    resolution_notes TEXT,

    -- Detection metadata
    detected_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    detected_by_rule UUID,
    metadata JSONB DEFAULT '{}'
);

-- Indexes for conflict management
CREATE INDEX IF NOT EXISTS idx_gov_conflicts_type ON seo_governance_conflicts(conflict_type);
CREATE INDEX IF NOT EXISTS idx_gov_conflicts_severity ON seo_governance_conflicts(severity);
CREATE INDEX IF NOT EXISTS idx_gov_conflicts_url ON seo_governance_conflicts(url);
CREATE INDEX IF NOT EXISTS idx_gov_conflicts_resolved ON seo_governance_conflicts(resolved_at) WHERE resolved_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_gov_conflicts_detected ON seo_governance_conflicts(detected_at DESC);

-- ============================================================================
-- GOVERNANCE AUDIT LOG
-- ============================================================================

CREATE TABLE IF NOT EXISTS seo_governance_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    action TEXT NOT NULL CHECK (action IN (
        'rule_created', 'rule_updated', 'rule_deleted', 'rule_executed',
        'emergency_deindex', 'emergency_nofollow', 'emergency_block_crawl', 'emergency_canonical_fix',
        'tier_changed', 'decision_updated', 'rollback', 'simulation_run'
    )),

    -- Actor information
    actor_user_id INTEGER REFERENCES admin_users(id),
    actor_email TEXT,
    actor_ip TEXT,

    -- Target information
    target_type TEXT NOT NULL CHECK (target_type IN ('rule', 'url', 'batch', 'config')),
    target_id TEXT,
    target_url TEXT,

    -- Change tracking (JSON snapshots)
    before_state JSONB,
    after_state JSONB,
    change_summary TEXT,

    -- Execution context
    reason TEXT,
    dry_run BOOLEAN NOT NULL DEFAULT false,
    affected_urls INTEGER DEFAULT 0,
    execution_time_ms INTEGER,

    -- Rollback support
    rollback_available BOOLEAN NOT NULL DEFAULT false,
    rollback_snapshot_id UUID,
    rollback_expires_at TIMESTAMP WITH TIME ZONE,

    -- Timestamps
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    request_id TEXT
);

-- Indexes for audit queries
CREATE INDEX IF NOT EXISTS idx_gov_audit_action ON seo_governance_audit_log(action);
CREATE INDEX IF NOT EXISTS idx_gov_audit_actor ON seo_governance_audit_log(actor_user_id);
CREATE INDEX IF NOT EXISTS idx_gov_audit_target ON seo_governance_audit_log(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_gov_audit_timestamp ON seo_governance_audit_log(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_gov_audit_dryrun ON seo_governance_audit_log(dry_run) WHERE dry_run = false;
CREATE INDEX IF NOT EXISTS idx_gov_audit_request ON seo_governance_audit_log(request_id);
CREATE INDEX IF NOT EXISTS idx_gov_audit_rollback ON seo_governance_audit_log(rollback_available, rollback_expires_at)
    WHERE rollback_available = true AND rollback_expires_at > NOW();

-- ============================================================================
-- ROLLBACK SNAPSHOTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS seo_governance_rollback_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    audit_log_id UUID NOT NULL REFERENCES seo_governance_audit_log(id) ON DELETE CASCADE,
    snapshot_type TEXT NOT NULL CHECK (snapshot_type IN ('rules', 'decisions', 'config')),
    snapshot_data JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (NOW() + INTERVAL '7 days')
);

CREATE INDEX IF NOT EXISTS idx_gov_snapshots_audit ON seo_governance_rollback_snapshots(audit_log_id);
CREATE INDEX IF NOT EXISTS idx_gov_snapshots_expires ON seo_governance_rollback_snapshots(expires_at);
CREATE INDEX IF NOT EXISTS idx_gov_snapshots_cleanup ON seo_governance_rollback_snapshots(expires_at)
    WHERE expires_at < NOW();

-- ============================================================================
-- EMERGENCY CONTROLS
-- ============================================================================

CREATE TABLE IF NOT EXISTS seo_emergency_controls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    control_type TEXT NOT NULL CHECK (control_type IN ('emergency_deindex', 'emergency_nofollow', 'emergency_block_crawl', 'emergency_canonical_fix')),
    name TEXT NOT NULL,
    description TEXT,

    -- Scope
    scope_urls TEXT[] DEFAULT '{}',
    scope_patterns TEXT[] DEFAULT '{}',
    scope_all_urls BOOLEAN NOT NULL DEFAULT false,

    -- Actions
    action_noindex BOOLEAN DEFAULT false,
    action_nofollow BOOLEAN DEFAULT false,
    action_block_crawl BOOLEAN DEFAULT false,
    action_force_canonical TEXT,

    -- Approval workflow
    requires_approval BOOLEAN NOT NULL DEFAULT true,
    approvers INTEGER[] DEFAULT '{}',
    requested_by INTEGER NOT NULL REFERENCES admin_users(id),
    approved_by INTEGER REFERENCES admin_users(id),
    approved_at TIMESTAMP WITH TIME ZONE,

    -- Status
    status TEXT NOT NULL DEFAULT 'pending_approval' CHECK (status IN ('pending_approval', 'active', 'expired', 'cancelled')),
    activated_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    cancelled_at TIMESTAMP WITH TIME ZONE,
    cancelled_by INTEGER REFERENCES admin_users(id),
    cancellation_reason TEXT,

    -- Auto-expiry
    auto_expire_hours INTEGER DEFAULT 24,

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes for emergency controls
CREATE INDEX IF NOT EXISTS idx_gov_emergency_type ON seo_emergency_controls(control_type);
CREATE INDEX IF NOT EXISTS idx_gov_emergency_status ON seo_emergency_controls(status);
CREATE INDEX IF NOT EXISTS idx_gov_emergency_active ON seo_emergency_controls(status, expires_at)
    WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_gov_emergency_requester ON seo_emergency_controls(requested_by);

-- ============================================================================
-- SIMULATION RESULTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS seo_governance_simulations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),

    -- Configuration
    simulation_config JSONB NOT NULL,

    -- Results summary
    total_urls INTEGER NOT NULL DEFAULT 0,
    processed_urls INTEGER NOT NULL DEFAULT 0,
    summary JSONB,

    -- Detailed results (stored separately for large simulations)
    results_stored BOOLEAN NOT NULL DEFAULT false,
    results_location TEXT, -- S3/path reference if stored externally

    -- Conflicts and warnings
    conflicts JSONB DEFAULT '[]',
    warnings TEXT[] DEFAULT '{}',

    -- Timestamps
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    created_by INTEGER REFERENCES admin_users(id)
);

CREATE INDEX IF NOT EXISTS idx_gov_simulations_status ON seo_governance_simulations(status);
CREATE INDEX IF NOT EXISTS idx_gov_simulations_created ON seo_governance_simulations(created_at DESC);

-- ============================================================================
-- VIEWS
-- ============================================================================

-- Active rules view
CREATE OR REPLACE VIEW seo_governance_active_rules AS
SELECT * FROM seo_governance_rules
WHERE enabled = true AND deleted_at IS NULL;

-- Governance dashboard view
CREATE OR REPLACE VIEW seo_governance_dashboard AS
SELECT
    -- Tier distribution
    COUNT(*) FILTER (WHERE index_tier = 'tier_1_critical') as tier_1_count,
    COUNT(*) FILTER (WHERE index_tier = 'tier_2_important') as tier_2_count,
    COUNT(*) FILTER (WHERE index_tier = 'tier_3_standard') as tier_3_count,
    COUNT(*) FILTER (WHERE index_tier = 'tier_4_supplemental') as tier_4_count,
    COUNT(*) FILTER (WHERE index_tier = 'tier_5_excluded') as tier_5_count,

    -- Crawl distribution
    COUNT(*) FILTER (WHERE crawl_tier = 'crawl_critical') as crawl_critical_count,
    COUNT(*) FILTER (WHERE crawl_tier = 'crawl_priority') as crawl_priority_count,
    COUNT(*) FILTER (WHERE crawl_tier = 'crawl_standard') as crawl_standard_count,

    -- Sitemap stats
    COUNT(*) FILTER (WHERE sitemap_include = true) as sitemap_included,
    COUNT(*) FILTER (WHERE sitemap_include = false) as sitemap_excluded,

    -- Quality distribution
    AVG(quality_score)::numeric(5,2) as avg_quality_score,

    -- Conflicts
    (SELECT COUNT(*) FROM seo_governance_conflicts WHERE resolved_at IS NULL) as unresolved_conflicts,

    -- Active emergency controls
    (SELECT COUNT(*) FROM seo_emergency_controls WHERE status = 'active') as active_emergencies,

    -- Expired decisions count
    COUNT(*) FILTER (WHERE expires_at < NOW()) as expired_decisions

FROM seo_governance_decisions;

-- Index bloat monitoring view
CREATE OR REPLACE VIEW seo_index_bloat_monitor AS
SELECT
    index_tier,
    COUNT(*) as page_count,
    CASE index_tier
        WHEN 'tier_1_critical' THEN 100
        WHEN 'tier_2_important' THEN 1000
        WHEN 'tier_3_standard' THEN 10000
        WHEN 'tier_4_supplemental' THEN 50000
        ELSE 0
    END as tier_limit,
    ROUND(
        (COUNT(*)::numeric / NULLIF(CASE index_tier
            WHEN 'tier_1_critical' THEN 100
            WHEN 'tier_2_important' THEN 1000
            WHEN 'tier_3_standard' THEN 10000
            WHEN 'tier_4_supplemental' THEN 50000
            ELSE 1
        END, 0)) * 100,
        2
    ) as percent_of_limit
FROM seo_governance_decisions
WHERE index_tier != 'tier_5_excluded'
GROUP BY index_tier;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Update timestamps
CREATE OR REPLACE FUNCTION update_governance_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_rules_updated_at ON seo_governance_rules;
CREATE TRIGGER update_rules_updated_at
    BEFORE UPDATE ON seo_governance_rules
    FOR EACH ROW
    EXECUTE FUNCTION update_governance_updated_at();

DROP TRIGGER IF EXISTS update_decisions_updated_at ON seo_governance_decisions;
CREATE TRIGGER update_decisions_updated_at
    BEFORE UPDATE ON seo_governance_decisions
    FOR EACH ROW
    EXECUTE FUNCTION update_governance_updated_at();

DROP TRIGGER IF EXISTS update_emergency_updated_at ON seo_emergency_controls;
CREATE TRIGGER update_emergency_updated_at
    BEFORE UPDATE ON seo_emergency_controls
    FOR EACH ROW
    EXECUTE FUNCTION update_governance_updated_at();

-- Auto-increment rule version
CREATE OR REPLACE FUNCTION increment_rule_version()
RETURNS TRIGGER AS $$
BEGIN
    NEW.version = OLD.version + 1;
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS trigger_increment_rule_version ON seo_governance_rules;
CREATE TRIGGER trigger_increment_rule_version
    BEFORE UPDATE ON seo_governance_rules
    FOR EACH ROW
    EXECUTE FUNCTION increment_rule_version();
