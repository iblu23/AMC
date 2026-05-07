/**
 * Sitemap Intelligence - Crawl Intelligence Platform
 * Enterprise-grade sitemap management with health metrics
 *
 * AMC 21-System Architecture:
 * - System 9: SEO Intelligence Engine
 * - System 10: Core Web Vitals & Performance
 * - System 14: Structured Data & Rich Snippets
 */

// ============================================================================
// SITEMAP SHARD TYPES
// ============================================================================

export const SITEMAP_TYPES = [
    'local-seo',           // Virtual procedure/location pages
    'static',              // Static marketing pages
    'procedures',          // Procedure detail pages
    'news',                // News/blog articles
    'staff',               // Staff/doctor profiles
    'gallery',             // Gallery sections
    'international',       // International patient pages
] as const;

export type SitemapType = (typeof SITEMAP_TYPES)[number];

export interface SitemapShard {
    id: string;
    type: SitemapType;
    shardNumber: number;
    locale: string;

    // File metadata
    filename: string;
    url: string;
    fileSizeBytes: number;
    urlCount: number;

    // Generation info
    generatedAt: string;
    generatedBy: 'manual' | 'scheduled' | 'auto' | 'api';
    generationDurationMs: number;

    // Content hash for diffing
    contentHash: string;
    previousHash?: string;

    // Status
    status: 'active' | 'stale' | 'regenerating' | 'failed' | 'deprecated';
    lastValidatedAt?: string;
    validationErrors?: string[];

    // Metrics
    metrics: ShardMetrics;
}

export interface ShardMetrics {
    // URL quality distribution
    totalUrls: number;
    indexableUrls: number;
    excludedUrls: number;
    orphanedUrls: number;
    staleUrls: number;
    thinContentUrls: number;

    // Canonical health
    canonicalSelfRefs: number;
    canonicalCrossRefs: number;
    canonicalConflicts: number;

    // Content freshness
    avgLastmodAge: number;      // Average age in hours
    oldestLastmod: string;
    newestLastmod: string;

    // Priority distribution
    priorityHigh: number;       // 0.8-1.0
    priorityMedium: number;   // 0.5-0.7
    priorityLow: number;      // 0.0-0.4

    // Change frequency
    alwaysCount: number;
    hourlyCount: number;
    dailyCount: number;
    weeklyCount: number;
    monthlyCount: number;
    yearlyCount: number;
    neverCount: number;
}

// ============================================================================
// URL ENTRY TYPES
// ============================================================================

export interface SitemapUrlEntry {
    id: string;
    url: string;
    loc: string;

    // Core sitemap fields
    lastmod: string;
    changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
    priority: number;

    // Alternate languages (hreflang)
    alternates: Array<{
        locale: string;
        url: string;
    }>;

    // Image entries
    images: Array<{
        loc: string;
        caption?: string;
        title?: string;
    }>;

    // Video entries (if applicable)
    videos?: Array<{
        thumbnail_loc: string;
        title: string;
        description: string;
        duration?: number;
    }>;

    // Shard assignment
    shardId: string;
    shardNumber: number;

    // Health status
    health: UrlHealthStatus;

    // Index status
    indexStatus: UrlIndexStatus;

    // Content metadata
    content: {
        title?: string;
        description?: string;
        wordCount?: number;
        qualityScore?: number;
        procedureSlug?: string;
        locationSlug?: string;
    };

    // Timestamps
    firstSeenAt: string;
    lastUpdatedAt: string;
    lastCrawledAt?: string;
    lastIndexedAt?: string;
}

export interface UrlHealthStatus {
    overall: 'healthy' | 'warning' | 'critical' | 'unknown';
    checks: {
        reachable: boolean;
        canonicalValid: boolean;
        noThinContent: boolean;
        noOrphan: boolean;
        fresh: boolean;
        properRedirects: boolean;
        noSoft404: boolean;
    };
    issues: string[];
    lastCheckedAt: string;
}

export interface UrlIndexStatus {
    inSitemap: boolean;
    inIndex: boolean;
    indexable: boolean;
    excludedReason?: string;
    canonicalTarget?: string;
    robotsDirective?: string;
}

// ============================================================================
// HEALTH METRICS
// ============================================================================

export interface SitemapHealthMetrics {
    overall: 'excellent' | 'good' | 'fair' | 'poor' | 'critical';
    score: number;  // 0-100

    // Coverage metrics
    totalUrls: number;
    indexableUrls: number;
    indexedUrls: number;       // Actually in search index
    coverage: number;          // indexed / indexable

    // Quality breakdown
    byHealth: {
        healthy: number;
        warning: number;
        critical: number;
        unknown: number;
    };

    // Exclusion reasons
    exclusions: {
        thinContent: number;
        canonicalConflict: number;
        robotsBlocked: number;
        orphaned: number;
        lowQuality: number;
        duplicate: number;
        manualNoindex: number;
    };

    // Crawl efficiency
    crawlStats: {
        avgResponseTime: number;
        errorRate: number;
        redirectChains: number;
        soft404s: number;
    };

    // Freshness
    freshness: {
        updated24h: number;
        updated7d: number;
        updated30d: number;
        stale90d: number;
        neverUpdated: number;
    };

    // Anomalies
    anomalies: SitemapAnomaly[];
}

export interface SitemapAnomaly {
    id: string;
    type: 'spike' | 'drop' | 'pattern' | 'outlier';
    category: 'url_count' | 'index_rate' | 'freshness' | 'errors' | 'duplicates';
    severity: 'info' | 'warning' | 'critical';
    description: string;
    affectedUrls: number;
    detectedAt: string;
    value: number;
    baseline: number;
    deviation: number;  // percentage
}

// ============================================================================
// DIFFING & COMPARISON
// ============================================================================

export interface SitemapDiff {
    id: string;
    shardId: string;
    comparedAt: string;

    // Previous state reference
    previousHash: string;
    currentHash: string;

    // URL changes
    urls: {
        added: SitemapUrlEntry[];
        removed: SitemapUrlEntry[];
        modified: Array<{
            url: string;
            fieldChanges: Array<{
                field: string;
                oldValue: unknown;
                newValue: unknown;
            }>;
        }>;
        unchanged: number;
    };

    // Metrics changes
    metricsDelta: {
        totalUrls: number;
        indexableUrls: number;
        excludedUrls: number;
    };

    // Impact analysis
    impact: {
        crawlBudgetImpact: number;  // estimated additional/missed URLs
        indexImpact: number;        // estimated index size change
        seoRisk: 'low' | 'medium' | 'high';
    };
}

// ============================================================================
// STALE & ORPHAN DETECTION
// ============================================================================

export interface StaleUrlDetection {
    url: string;
    type: 'stale' | 'orphan' | 'thin' | 'duplicate';
    detectedAt: string;

    // Stale criteria
    criteria: {
        lastModifiedDays?: number;
        noTrafficDays?: number;
        lowQualityScore?: number;
        noInternalLinks?: boolean;
        duplicateOf?: string;
    };

    // Suggested action
    recommendation: 'refresh' | 'noindex' | 'remove' | 'investigate';
    autoActionable: boolean;

    // History
    firstDetectedAt: string;
    detectionCount: number;
    lastAction?: string;
}

export interface OrphanDetectionConfig {
    minInternalLinks: number;
    checkPeriodDays: number;
    excludePatterns: string[];
    autoTag: boolean;
}

// ============================================================================
// REGENERATION
// ============================================================================

export interface RegenerationJob {
    id: string;
    type: 'full' | 'partial' | 'incremental';
    scope: {
        shards?: string[];
        sitemapTypes?: SitemapType[];
        locales?: string[];
        urlPatterns?: string[];
    };

    // Status
    status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
    progress: {
        totalShards: number;
        completedShards: number;
        totalUrls: number;
        processedUrls: number;
        failedUrls: number;
    };

    // Options
    options: {
        validateAfter: boolean;
        pingSearchEngines: boolean;
        dryRun: boolean;
        forceRefresh: boolean;
        maxUrlsPerShard: number;
    };

    // Results
    results?: {
        shardsGenerated: number;
        urlsAdded: number;
        urlsRemoved: number;
        urlsUpdated: number;
        errors: string[];
        durationMs: number;
    };

    // Timestamps
    createdAt: string;
    startedAt?: string;
    completedAt?: string;
    createdBy: number;
}

// ============================================================================
// SHARD BALANCING
// ============================================================================

export interface ShardBalanceAnalysis {
    currentDistribution: Array<{
        shardId: string;
        urlCount: number;
        sizeBytes: number;
        health: 'optimal' | 'overloaded' | 'underloaded';
    }>;

    recommendations: Array<{
        action: 'split' | 'merge' | 'rebalance';
        targetShardId: string;
        reason: string;
        estimatedImpact: {
            urlsMoved: number;
            performanceGain: number;
        };
    }>;

    optimalShardCount: number;
    currentShardCount: number;
}

// ============================================================================
// ADMIN DASHBOARD TYPES
// ============================================================================

export interface SitemapDashboardSummary {
    // Overview
    totalShards: number;
    totalUrls: number;
    totalIndexable: number;
    healthScore: number;

    // By type
    byType: Record<SitemapType, {
        shards: number;
        urls: number;
        health: 'healthy' | 'warning' | 'critical';
    }>;

    // By locale
    byLocale: Record<string, {
        shards: number;
        urls: number;
        hreflangCompleteness: number;
    }>;

    // Issues requiring attention
    issues: {
        staleShards: number;
        failedShards: number;
        orphanedUrls: number;
        excludedUrls: number;
        anomalies: number;
    };

    // Recent activity
    recent: {
        lastRegeneration: string;
        lastValidation: string;
        pendingJobs: number;
    };
}

export interface SitemapShardDetail extends SitemapShard {
    urls: SitemapUrlEntry[];
    recentDiffs: SitemapDiff[];
    healthHistory: Array<{
        timestamp: string;
        score: number;
        issues: number;
    }>;
}

// ============================================================================
// API REQUEST/RESPONSE TYPES
// ============================================================================

export interface ListShardsRequest {
    type?: SitemapType;
    locale?: string;
    status?: SitemapShard['status'];
    includeUrls?: boolean;
    limit?: number;
    offset?: number;
}

export interface RegenerateRequest {
    type: 'full' | 'partial' | 'incremental';
    scope: RegenerationJob['scope'];
    options?: Partial<RegenerationJob['options']>;
    dryRun?: boolean;
}

export interface ValidateRequest {
    shardIds?: string[];
    urlPatterns?: string[];
    checkHealth?: boolean;
    checkIndexStatus?: boolean;
}

export interface DetectStaleRequest {
    criteria: {
        maxAgeDays?: number;
        minQualityScore?: number;
        requireTraffic?: boolean;
    };
    autoTag?: boolean;
    dryRun?: boolean;
}

export interface RebalanceRequest {
    targetUrlsPerShard?: number;
    maxShardSizeBytes?: number;
    dryRun?: boolean;
}

// ============================================================================
// CONFIGURATION
// ============================================================================

export interface SitemapIntelligenceConfig {
    // Shard limits
    maxUrlsPerShard: number;      // Default: 45,000 (Google limit is 50,000)
    maxShardSizeBytes: number;    // Default: 45MB (Google limit is 50MB)
    minUrlsPerShard: number;      // Default: 1,000

    // Health thresholds
    healthThresholds: {
        excellent: number;  // 90-100
        good: number;       // 70-89
        fair: number;       // 50-69
        poor: number;       // 30-49
        critical: number;   // 0-29
    };

    // Stale detection
    staleDetection: {
        maxAgeDays: number;
        noTrafficThresholdDays: number;
        lowQualityThreshold: number;
    };

    // Auto-regeneration
    autoRegenerate: {
        enabled: boolean;
        schedule: string;   // cron expression
        onStaleDetected: boolean;
        onAnomalyDetected: boolean;
    };

    // Validation
    validation: {
        enabled: boolean;
        schedule: string;
        checkReachability: boolean;
        checkIndexStatus: boolean;
    };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

export function calculateShardHealth(metrics: ShardMetrics): number {
    let score = 100;

    // Deduct for excluded URLs
    const exclusionRate = metrics.excludedUrls / metrics.totalUrls;
    score -= exclusionRate * 20;

    // Deduct for orphaned URLs
    const orphanRate = metrics.orphanedUrls / metrics.totalUrls;
    score -= orphanRate * 30;

    // Deduct for stale URLs
    const staleRate = metrics.staleUrls / metrics.totalUrls;
    score -= staleRate * 15;

    // Deduct for thin content
    const thinRate = metrics.thinContentUrls / metrics.totalUrls;
    score -= thinRate * 25;

    // Deduct for canonical conflicts
    const conflictRate = metrics.canonicalConflicts / metrics.totalUrls;
    score -= conflictRate * 10;

    return Math.max(0, Math.round(score));
}

export function getShardStatus(healthScore: number): SitemapShard['status'] {
    if (healthScore >= 80) return 'active';
    if (healthScore >= 50) return 'stale';
    return 'failed';
}

export function shouldRegenerate(shard: SitemapShard): boolean {
    // Regenerate if stale
    if (shard.status === 'stale') return true;

    // Regenerate if health is poor
    if (shard.metrics && calculateShardHealth(shard.metrics) < 50) return true;

    // Regenerate if too old
    const age = Date.now() - new Date(shard.generatedAt).getTime();
    const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days
    if (age > maxAge) return true;

    return false;
}
