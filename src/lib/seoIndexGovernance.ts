/**
 * SEO Index Governance - Enterprise-grade crawl/index control system
 *
 * AMC 21-System Architecture:
 * - System 9: SEO Intelligence Engine
 * - System 19: Deployment & Release Intelligence
 * - System 8: Security & Compliance (audit logging)
 */

// ============================================================================
// INDEX TIERS
// ============================================================================

export const INDEX_TIERS = [
    'tier_1_critical',      // Core business pages - always index
    'tier_2_important',     // High-value pages - prefer index
    'tier_3_standard',      // Regular content - conditional index
    'tier_4_supplemental',  // Supporting content - low priority
    'tier_5_excluded',      // Should not index
] as const;

export type IndexTier = (typeof INDEX_TIERS)[number];

export interface IndexTierConfig {
    tier: IndexTier;
    label: string;
    description: string;
    defaultRobots: 'index,follow' | 'noindex,follow' | 'noindex,nofollow';
    maxPages: number;           // Budget limit
    qualityThreshold: number;   // Minimum quality score
    crawlFrequency: 'hourly' | 'daily' | 'weekly' | 'monthly' | 'never';
    sitemapPriority: number;    // 0.0 - 1.0
    autoNoindexOnQualityDrop: boolean;
}

export const INDEX_TIER_CONFIGS: Record<IndexTier, IndexTierConfig> = {
    tier_1_critical: {
        tier: 'tier_1_critical',
        label: 'Tier 1: Critical',
        description: 'Core business pages - homepage, key services, main procedures',
        defaultRobots: 'index,follow',
        maxPages: 100,
        qualityThreshold: 70,
        crawlFrequency: 'daily',
        sitemapPriority: 1.0,
        autoNoindexOnQualityDrop: false,
    },
    tier_2_important: {
        tier: 'tier_2_important',
        label: 'Tier 2: Important',
        description: 'High-value local SEO pages with strong content',
        defaultRobots: 'index,follow',
        maxPages: 1000,
        qualityThreshold: 60,
        crawlFrequency: 'weekly',
        sitemapPriority: 0.8,
        autoNoindexOnQualityDrop: true,
    },
    tier_3_standard: {
        tier: 'tier_3_standard',
        label: 'Tier 3: Standard',
        description: 'Regular content meeting basic quality standards',
        defaultRobots: 'index,follow',
        maxPages: 10000,
        qualityThreshold: 50,
        crawlFrequency: 'weekly',
        sitemapPriority: 0.5,
        autoNoindexOnQualityDrop: true,
    },
    tier_4_supplemental: {
        tier: 'tier_4_supplemental',
        label: 'Tier 4: Supplemental',
        description: 'Supporting content - low priority indexing',
        defaultRobots: 'index,follow',
        maxPages: 50000,
        qualityThreshold: 40,
        crawlFrequency: 'monthly',
        sitemapPriority: 0.3,
        autoNoindexOnQualityDrop: true,
    },
    tier_5_excluded: {
        tier: 'tier_5_excluded',
        label: 'Tier 5: Excluded',
        description: 'Pages that should not be indexed',
        defaultRobots: 'noindex,nofollow',
        maxPages: Infinity,
        qualityThreshold: 0,
        crawlFrequency: 'never',
        sitemapPriority: 0,
        autoNoindexOnQualityDrop: false,
    },
};

// ============================================================================
// CRAWL TIERS
// ============================================================================

export const CRAWL_TIERS = [
    'crawl_critical',   // Immediate - medical emergencies, time-sensitive
    'crawl_priority',   // High - core business pages
    'crawl_standard',   // Normal - regular content
    'crawl_background', // Low - supplemental content
    'crawl_never',      // Never - excluded from crawling
] as const;

export type CrawlTier = (typeof CRAWL_TIERS)[number];

export interface CrawlTierConfig {
    tier: CrawlTier;
    label: string;
    rateLimitPerHour: number;
    concurrentRequests: number;
    retryPolicy: 'immediate' | 'exponential' | 'none';
    freshnessHours: number;     // How often to recrawl
    budgetAllocation: number;   // % of total crawl budget
}

export const CRAWL_TIER_CONFIGS: Record<CrawlTier, CrawlTierConfig> = {
    crawl_critical: {
        tier: 'crawl_critical',
        label: 'Critical Crawl',
        rateLimitPerHour: 1000,
        concurrentRequests: 10,
        retryPolicy: 'immediate',
        freshnessHours: 4,
        budgetAllocation: 30,
    },
    crawl_priority: {
        tier: 'crawl_priority',
        label: 'Priority Crawl',
        rateLimitPerHour: 500,
        concurrentRequests: 5,
        retryPolicy: 'exponential',
        freshnessHours: 24,
        budgetAllocation: 40,
    },
    crawl_standard: {
        tier: 'crawl_standard',
        label: 'Standard Crawl',
        rateLimitPerHour: 100,
        concurrentRequests: 3,
        retryPolicy: 'exponential',
        freshnessHours: 168, // 7 days
        budgetAllocation: 25,
    },
    crawl_background: {
        tier: 'crawl_background',
        label: 'Background Crawl',
        rateLimitPerHour: 50,
        concurrentRequests: 1,
        retryPolicy: 'exponential',
        freshnessHours: 720, // 30 days
        budgetAllocation: 5,
    },
    crawl_never: {
        tier: 'crawl_never',
        label: 'Never Crawl',
        rateLimitPerHour: 0,
        concurrentRequests: 0,
        retryPolicy: 'none',
        freshnessHours: Infinity,
        budgetAllocation: 0,
    },
};

// ============================================================================
// GOVERNANCE RULES
// ============================================================================

export const RULE_ACTIONS = [
    'set_index_tier',
    'set_crawl_tier',
    'force_noindex',
    'force_index',
    'force_canonical',
    'exclude_sitemap',
    'include_sitemap',
    'set_crawl_priority',
    'block_crawl',
    'allow_crawl',
] as const;

export type RuleAction = (typeof RULE_ACTIONS)[number];

export const RULE_CONDITIONS = [
    'url_pattern',
    'quality_score_below',
    'quality_score_above',
    'has_content_override',
    'is_ai_generated',
    'duplicate_risk_high',
    'procedure_category',
    'location_country',
    'page_age_days',
    'traffic_last_30d',
    'has_canonical_conflict',
    'is_orphan_page',
    'internal_links_count',
] as const;

export type RuleCondition = (typeof RULE_CONDITIONS)[number];

export interface GovernanceRule {
    id: string;
    name: string;
    description: string;
    enabled: boolean;
    priority: number;           // 1-100, higher = evaluated first
    conditions: RuleConditionGroup;
    actions: RuleActionConfig[];
    scope: {
        urls?: string[];
        urlPatterns?: string[];
        procedureSlugs?: string[];
        locationSlugs?: string[];
        locales?: string[];
    };
    schedule?: {
        activeFrom?: string;
        activeUntil?: string;
        timezone?: string;
    };
    metadata: {
        createdBy: number;
        createdAt: string;
        updatedAt: string;
        version: number;
        tags: string[];
    };
}

export interface RuleConditionGroup {
    operator: 'AND' | 'OR';
    conditions: Array<{
        type: RuleCondition;
        operator: 'equals' | 'not_equals' | 'contains' | 'gt' | 'lt' | 'gte' | 'lte' | 'regex';
        value: string | number | boolean | string[];
        negate?: boolean;
    }>;
    groups?: RuleConditionGroup[]; // Nested groups
}

export interface RuleActionConfig {
    action: RuleAction;
    value?: string | number | boolean;
    duration?: number;          // Temporary action duration (hours)
    reason?: string;
}

// ============================================================================
// RULE EVALUATION RESULTS
// ============================================================================

export interface RuleEvaluationResult {
    url: string;
    ruleId: string;
    ruleName: string;
    matched: boolean;
    conditionsMet: Array<{
        condition: RuleCondition;
        expected: unknown;
        actual: unknown;
        matched: boolean;
    }>;
    actions: RuleActionConfig[];
    effectiveTier?: IndexTier;
    effectiveCrawlTier?: CrawlTier;
    appliedAt: string;
}

export interface GovernanceDecision {
    url: string;
    procedureSlug: string;
    locationSlug: string;
    locale: string;
    indexDecision: {
        tier: IndexTier;
        robotsDirective: string;
        reason: string;
        overridden: boolean;
    };
    crawlDecision: {
        tier: CrawlTier;
        frequency: string;
        budgetPriority: number;
        reason: string;
    };
    sitemapDecision: {
        include: boolean;
        priority: number;
        changefreq: string;
        reason: string;
    };
    canonicalDecision: {
        url: string;
        selfReferencing: boolean;
        reason: string;
    };
    appliedRules: RuleEvaluationResult[];
    conflicts: GovernanceConflict[];
    warnings: string[];
    computedAt: string;
}

// ============================================================================
// CONFLICT DETECTION
// ============================================================================

export interface GovernanceConflict {
    id: string;
    type: 'index_noindex' | 'canonical_mismatch' | 'tier_override' | 'crawl_block_index';
    severity: 'critical' | 'high' | 'medium' | 'low';
    description: string;
    conflictingRules: string[];
    suggestedResolution: string;
    autoResolvable: boolean;
    detectedAt: string;
}

// ============================================================================
// AUDIT & ROLLBACK
// ============================================================================

export interface GovernanceAuditLog {
    id: string;
    action: 'rule_created' | 'rule_updated' | 'rule_deleted' | 'rule_executed' | 'emergency_deindex' | 'tier_changed' | 'rollback';
    actor: {
        userId: number;
        email: string;
        ip: string;
    };
    target: {
        type: 'rule' | 'url' | 'batch' | 'config';
        id: string;
        url?: string;
    };
    before?: GovernanceRule | GovernanceDecision | unknown;
    after?: GovernanceRule | GovernanceDecision | unknown;
    reason?: string;
    dryRun: boolean;
    affectedUrls: number;
    executionTimeMs: number;
    rollbackAvailable: boolean;
    rollbackData?: string;
    timestamp: string;
}

export interface RollbackSnapshot {
    id: string;
    auditLogId: string;
    snapshotType: 'rules' | 'decisions' | 'config';
    data: unknown;
    createdAt: string;
    expiresAt: string;
}

// ============================================================================
// SIMULATION / DRY RUN
// ============================================================================

export interface SimulationRequest {
    rules: GovernanceRule[];
    urls: string[];
    sampleSize?: number;
    randomSample?: boolean;
    includeCurrentState: boolean;
}

export interface SimulationResult {
    id: string;
    status: 'pending' | 'running' | 'completed' | 'failed';
    totalUrls: number;
    processedUrls: number;
    results: Array<{
        url: string;
        currentDecision?: GovernanceDecision;
        simulatedDecision: GovernanceDecision;
        changes: Array<{
            field: string;
            oldValue: unknown;
            newValue: unknown;
            impact: 'critical' | 'high' | 'medium' | 'low';
        }>;
    }>;
    summary: {
        urlsWouldBeNoindexed: number;
        urlsWouldBeIndexed: number;
        tierChanges: Record<IndexTier, number>;
        crawlTierChanges: Record<CrawlTier, number>;
        estimatedCrawlBudgetImpact: number;
        estimatedIndexSizeImpact: number;
    };
    conflicts: GovernanceConflict[];
    warnings: string[];
    startedAt: string;
    completedAt?: string;
}

// ============================================================================
// EMERGENCY CONTROLS
// ============================================================================

export interface EmergencyControl {
    id: string;
    type: 'emergency_deindex' | 'emergency_nofollow' | 'emergency_block_crawl' | 'emergency_canonical_fix';
    name: string;
    description: string;
    scope: {
        urls?: string[];
        patterns?: string[];
        allUrls?: boolean;
    };
    action: {
        noindex?: boolean;
        nofollow?: boolean;
        blockCrawl?: boolean;
        forceCanonical?: string;
    };
    requiresApproval: boolean;
    approvers?: number[];
    autoExpireHours?: number;
    status: 'pending_approval' | 'active' | 'expired' | 'cancelled';
    requestedBy: number;
    approvedBy?: number;
    activatedAt?: string;
    expiresAt?: string;
}

// ============================================================================
// INDEX BLOAT PROTECTION
// ============================================================================

export interface IndexBloatConfig {
    maxTotalPages: number;
    maxPerTier: Record<IndexTier, number>;
    autoCleanup: {
        enabled: boolean;
        minQualityScore: number;
        minTraffic30d: number;
        ageThresholdDays: number;
    };
    warnings: {
        at80Percent: boolean;
        at90Percent: boolean;
        at95Percent: boolean;
    };
}

export interface CrawlBudgetConfig {
    dailyRequestLimit: number;
    maxConcurrent: number;
    perTierAllocation: Record<CrawlTier, number>;
    dynamicAdjustment: boolean;
    respectRobotsTxt: boolean;
    crawlDelayMs: number;
}

// ============================================================================
// API REQUEST/RESPONSE TYPES
// ============================================================================

export interface CreateRuleRequest {
    name: string;
    description: string;
    enabled?: boolean;
    priority: number;
    conditions: RuleConditionGroup;
    actions: RuleActionConfig[];
    scope?: GovernanceRule['scope'];
    schedule?: GovernanceRule['schedule'];
}

export interface UpdateRuleRequest extends Partial<CreateRuleRequest> {
    enabled?: boolean;
}

export interface EvaluateUrlRequest {
    url: string;
    context?: {
        qualityScore?: number;
        hasOverride?: boolean;
        traffic?: number;
    };
}

export interface BatchGovernanceRequest {
    urls?: string[];
    filters?: {
        procedureSlugs?: string[];
        locationSlugs?: string[];
        locales?: string[];
        tiers?: IndexTier[];
    };
    dryRun: boolean;
    reason?: string;
}

export interface BatchGovernanceResponse {
    processed: number;
    changed: number;
    errors: number;
    results: Array<{
        url: string;
        success: boolean;
        oldTier?: IndexTier;
        newTier?: IndexTier;
        error?: string;
    }>;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

export function getIndexTierForScore(score: number): IndexTier {
    if (score >= 85) return 'tier_2_important';
    if (score >= 70) return 'tier_3_standard';
    if (score >= 50) return 'tier_4_supplemental';
    return 'tier_5_excluded';
}

export function getCrawlTierForIndexTier(indexTier: IndexTier): CrawlTier {
    switch (indexTier) {
        case 'tier_1_critical': return 'crawl_critical';
        case 'tier_2_important': return 'crawl_priority';
        case 'tier_3_standard': return 'crawl_standard';
        case 'tier_4_supplemental': return 'crawl_background';
        case 'tier_5_excluded': return 'crawl_never';
        default: return 'crawl_never';
    }
}

export function checkIndexBloat(currentCounts: Record<IndexTier, number>, config: IndexBloatConfig): {
    isBloated: boolean;
    severity: 'none' | 'warning' | 'critical';
    message: string;
    affectedTiers: IndexTier[];
} {
    const total = Object.values(currentCounts).reduce((a, b) => a + b, 0);
    const totalPercent = (total / config.maxTotalPages) * 100;

    let severity: 'none' | 'warning' | 'critical' = 'none';
    let message = '';

    if (totalPercent >= 95) {
        severity = 'critical';
        message = `Index at ${totalPercent.toFixed(1)}% capacity - emergency action required`;
    } else if (totalPercent >= 90) {
        severity = 'warning';
        message = `Index at ${totalPercent.toFixed(1)}% capacity - cleanup recommended`;
    } else if (totalPercent >= 80 && config.warnings.at80Percent) {
        severity = 'warning';
        message = `Index at ${totalPercent.toFixed(1)}% capacity - monitor closely`;
    }

    // Check per-tier limits
    const affectedTiers: IndexTier[] = [];
    for (const [tier, count] of Object.entries(currentCounts)) {
        const limit = config.maxPerTier[tier as IndexTier];
        if (count > limit) {
            affectedTiers.push(tier as IndexTier);
            if (severity === 'none') {
                severity = 'warning';
                message = `Tier ${tier} exceeds limit (${count}/${limit})`;
            }
        }
    }

    return {
        isBloated: severity !== 'none',
        severity,
        message,
        affectedTiers,
    };
}
