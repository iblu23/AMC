/**
 * Virtual SEO Page Explorer - Type Definitions
 * Enterprise-grade observability layer for virtual local SEO pages
 *
 * AMC 21-System Architecture:
 * - System 9: SEO Intelligence Engine
 * - System 10: Core Web Vitals & Performance
 * - System 14: Structured Data & Rich Snippets
 * - System 18: Analytics & Feedback Intelligence
 */

import type { VirtualLocalSeoPage, LocalSeoIndexability } from '@/server/services/localSeoVirtualCatalog';

// Re-export for convenience
export type { LocalSeoIndexability };

// ============================================================================
// ENUMS & CONSTANTS
// ============================================================================

export const VIRTUAL_SEO_ENTITY_TYPES = ['procedure', 'location', 'content_location', 'faq', 'physician'] as const;
export type VirtualSeoEntityType = (typeof VIRTUAL_SEO_ENTITY_TYPES)[number];

export const CACHE_STATUS_TYPES = ['hit', 'miss', 'stale', 'bypass'] as const;
export type CacheStatusType = (typeof CACHE_STATUS_TYPES)[number];

export const ELIGIBILITY_DECISIONS = [
    'eligible',
    'thin_content',
    'missing_entity',
    'robots_blocked',
    'canonical_conflict',
    'not_published',
    'archived',
] as const;
export type EligibilityDecision = (typeof ELIGIBILITY_DECISIONS)[number];

export const RESOLVER_EXECUTION_STEPS = [
    'parse_url',
    'load_procedure',
    'load_location',
    'load_override',
    'load_faqs',
    'load_physicians',
    'evaluate_indexability',
    'generate_metadata',
    'build_schema',
    'apply_cache',
] as const;
export type ResolverExecutionStep = (typeof RESOLVER_EXECUTION_STEPS)[number];

// ============================================================================
// CORE DTOs
// ============================================================================

export interface VirtualSeoPageIdentifier {
    /** Canonical URL path (e.g., /pl/zabiegi/lifting-twarzy/berlin) */
    canonicalPath: string;
    /** Locale code */
    locale: string;
    /** Procedure slug */
    procedureSlug: string;
    /** Location slug */
    locationSlug: string;
}

export interface VirtualSeoSearchFilters {
    /** Filter by locale */
    locale?: string;
    /** Filter by procedure slug pattern */
    procedureSlug?: string;
    /** Filter by location slug pattern */
    locationSlug?: string;
    /** Filter by indexability status */
    indexability?: LocalSeoIndexability;
    /** Filter by eligibility decision */
    eligibility?: EligibilityDecision;
    /** Include only pages with overrides */
    hasOverride?: boolean;
    /** Include only pages with AI content */
    hasAiContent?: boolean;
    /** Include only pages with specific noindex reasons */
    noindexReason?: string;
}

export interface VirtualSeoSearchRequest {
    /** Search query (matches procedure name, location name, or path) */
    query?: string;
    /** Pagination offset */
    offset?: number;
    /** Pagination limit (max 100) */
    limit?: number;
    /** Filter criteria */
    filters?: VirtualSeoSearchFilters;
    /** Include debug information */
    includeDebug?: boolean;
    /** Force cache bypass */
    bypassCache?: boolean;
}

export interface VirtualSeoSearchResult {
    /** Total matching pages */
    total: number;
    /** Current page results */
    pages: VirtualSeoPageSummary[];
    /** Search execution metadata */
    meta: VirtualSeoSearchMeta;
}

export interface VirtualSeoPageSummary {
    /** Page identifier */
    id: VirtualSeoPageIdentifier;
    /** Indexability status */
    indexability: LocalSeoIndexability;
    /** Eligibility decision */
    eligibility: EligibilityDecision;
    /** Page title */
    title: string;
    /** Page description */
    description: string;
    /** Noindex reasons (if applicable) */
    noindexReasons: string[];
    /** Canonical URL override (if any) */
    canonicalOverride: string | null;
    /** Robots directives */
    robotsDirectives: string | null;
    /** Has content location override */
    hasOverride: boolean;
    /** Has AI-generated content */
    hasAiContent: boolean;
    /** Source entity IDs */
    sourceEntities: VirtualSeoSourceEntities;
    /** Cache status */
    cacheStatus: CacheStatusInfo;
    /** ISR revalidation info */
    isrInfo: IsrRevalidationInfo;
    /** Sitemap shard assignment */
    sitemapShard: SitemapShardInfo;
    /** Last modified timestamp */
    lastModified: string;
    /** Computed SEO score (0-100) */
    seoScore: number;
}

export interface VirtualSeoSourceEntities {
    /** Procedure entity ID */
    procedureId: number | null;
    /** Location entity ID */
    locationId: number | null;
    /** Content location override ID */
    contentLocationId: number | null;
    /** FAQ count */
    faqCount: number;
    /** Physician count */
    physicianCount: number;
}

export interface CacheStatusInfo {
    /** Cache hit/miss/stale/bypass */
    status: CacheStatusType;
    /** Cache key used */
    cacheKey?: string;
    /** Cache tags */
    tags: string[];
    /** TTL remaining (seconds) */
    ttlRemaining?: number;
    /** Cached at timestamp */
    cachedAt?: string;
}

export interface IsrRevalidationInfo {
    /** ISR revalidation period (seconds) */
    revalidateSeconds: number;
    /** Last revalidation timestamp */
    lastRevalidatedAt?: string;
    /** Next scheduled revalidation */
    nextRevalidationAt?: string;
    /** On-demand revalidation supported */
    supportsOdr: boolean;
}

export interface SitemapShardInfo {
    /** Total shards */
    totalShards: number;
    /** Assigned shard number (1-based) */
    assignedShard: number;
    /** Shard URL */
    shardUrl: string;
    /** Position within shard */
    positionInShard: number;
}

export interface VirtualSeoSearchMeta {
    /** Search execution time (ms) */
    executionTimeMs: number;
    /** Cache status for search itself */
    searchCacheStatus: CacheStatusType;
    /** Whether results were truncated */
    truncated: boolean;
    /** Applied filters */
    appliedFilters: VirtualSeoSearchFilters;
    /** Request ID for debugging */
    requestId: string;
}

// ============================================================================
// DETAIL DTOs
// ============================================================================

export interface VirtualSeoPageDetail {
    /** Page identifier */
    id: VirtualSeoPageIdentifier;
    /** Full page data from resolver */
    page: VirtualLocalSeoPage;
    /** Generated metadata */
    metadata: VirtualSeoGeneratedMetadata;
    /** Generated schema markup */
    schema: VirtualSeoGeneratedSchema;
    /** Debug information */
    debug: VirtualSeoDebugInfo;
    /** Audit trail */
    audit: VirtualSeoAuditInfo;
}

export interface VirtualSeoGeneratedMetadata {
    /** Page title */
    title: string;
    /** Meta description */
    description: string;
    /** Keywords */
    keywords: string[];
    /** Canonical URL */
    canonicalUrl: string;
    /** Robots meta tag */
    robots: string;
    /** Open Graph title */
    ogTitle: string;
    /** Open Graph description */
    ogDescription: string;
    /** Open Graph image URL */
    ogImageUrl: string | null;
    /** Open Graph image alt */
    ogImageAlt: string | null;
    /** H1 heading */
    h1: string;
    /** Hreflang links */
    hreflang: VirtualSeoHreflangLink[];
}

export interface VirtualSeoHreflangLink {
    /** Locale code */
    locale: string;
    /** URL for this locale */
    url: string;
    /** Is this the x-default */
    isDefault: boolean;
}

export interface VirtualSeoGeneratedSchema {
    /** MedicalProcedure schema */
    medicalProcedure: unknown | null;
    /** FAQPage schema (if FAQs present) */
    faqPage: unknown | null;
    /** BreadcrumbList schema */
    breadcrumbList: unknown | null;
    /** Physician schemas */
    physicians: unknown[];
    /** WebPage schema */
    webPage: unknown | null;
    /** Schema validation errors */
    validationErrors: string[];
}

export interface VirtualSeoDebugInfo {
    /** Resolver execution trace */
    executionTrace: ResolverExecutionTrace;
    /** Cache operation details */
    cacheOperations: CacheOperationDetail[];
    /** Entity resolution details */
    entityResolution: EntityResolutionDetail[];
    /** Eligibility evaluation log */
    eligibilityLog: EligibilityEvaluationLog;
    /** SQL queries executed */
    sqlQueries: SqlQueryDetail[];
    /** Warnings detected */
    warnings: string[];
}

export interface ResolverExecutionTrace {
    /** Steps executed */
    steps: ResolverStepInfo[];
    /** Total execution time (ms) */
    totalTimeMs: number;
    /** Slowest step */
    slowestStep?: ResolverStepInfo;
}

export interface ResolverStepInfo {
    /** Step name */
    step: ResolverExecutionStep;
    /** Start timestamp */
    startedAt: string;
    /** Duration (ms) */
    durationMs: number;
    /** Success status */
    success: boolean;
    /** Error message (if failed) */
    error?: string;
    /** Metadata */
    metadata?: Record<string, unknown>;
}

export interface CacheOperationDetail {
    /** Operation type */
    operation: 'get' | 'set' | 'invalidate' | 'skip';
    /** Cache key */
    key: string;
    /** Result status */
    status: CacheStatusType;
    /** Duration (ms) */
    durationMs: number;
    /** Cache tags involved */
    tags: string[];
}

export interface EntityResolutionDetail {
    /** Entity type */
    entityType: VirtualSeoEntityType;
    /** Entity ID */
    entityId: number | null;
    /** Resolution status */
    status: 'found' | 'not_found' | 'error' | 'skipped';
    /** Query executed */
    query: string;
    /** Duration (ms) */
    durationMs: number;
    /** Row count returned */
    rowCount: number;
}

export interface EligibilityEvaluationLog {
    /** Evaluation inputs */
    inputs: {
        procedureWordCount: number;
        localContentWordCount: number;
        robotsDirective: string | null;
        canonicalUrl: string | null;
    };
    /** Rules evaluated */
    rules: EligibilityRuleEvaluation[];
    /** Final decision */
    finalDecision: EligibilityDecision;
}

export interface EligibilityRuleEvaluation {
    /** Rule name */
    rule: string;
    /** Rule passed */
    passed: boolean;
    /** Rule weight (0-1) */
    weight: number;
    /** Details */
    details?: Record<string, unknown>;
}

export interface SqlQueryDetail {
    /** Query purpose */
    purpose: string;
    /** Query hash (for deduplication) */
    queryHash: string;
    /** Duration (ms) */
    durationMs: number;
    /** Rows returned/affected */
    rows: number;
}

export interface VirtualSeoAuditInfo {
    /** Page creation info */
    createdAt: string;
    /** Page last update */
    updatedAt: string;
    /** Content location version (if exists) */
    contentLocationVersion?: number;
    /** Procedure update timestamp */
    procedureUpdatedAt?: string;
    /** Location update timestamp */
    locationUpdatedAt?: string;
    /** Last cache invalidation */
    lastCacheInvalidation?: string;
    /** Cache invalidation reason */
    cacheInvalidationReason?: string;
}

// ============================================================================
// STATS & AGGREGATION DTOs
// ============================================================================

export interface VirtualSeoStats {
    /** Total virtual pages */
    totalPages: number;
    /** Pages by indexability */
    byIndexability: Record<LocalSeoIndexability, number>;
    /** Pages by eligibility */
    byEligibility: Record<EligibilityDecision, number>;
    /** Pages by locale */
    byLocale: Record<string, number>;
    /** Cache statistics */
    cacheStats: VirtualSeoCacheStats;
    /** Sitemap statistics */
    sitemapStats: VirtualSeoSitemapStats;
    /** Content quality stats */
    contentStats: VirtualSeoContentStats;
}

export interface VirtualSeoCacheStats {
    /** Cache hit rate (0-1) */
    hitRate: number;
    /** Average TTL remaining (seconds) */
    avgTtlRemaining: number;
    /** Cache entries by tag */
    entriesByTag: Record<string, number>;
    /** Total cache size estimate (bytes) */
    estimatedSizeBytes: number;
}

export interface VirtualSeoSitemapStats {
    /** Total shards */
    totalShards: number;
    /** URLs per shard (average) */
    avgUrlsPerShard: number;
    /** Largest shard */
    largestShard: { shardNumber: number; urlCount: number };
    /** Indexable URLs in sitemap */
    indexableUrls: number;
}

export interface VirtualSeoContentStats {
    /** Pages with AI-generated content */
    aiGeneratedCount: number;
    /** Average content word count */
    avgWordCount: number;
    /** Pages below word threshold */
    belowThresholdCount: number;
    /** Pages with overrides */
    overrideCount: number;
    /** Average SEO score */
    avgSeoScore: number;
}

// ============================================================================
// BULK OPERATION DTOs
// ============================================================================

export interface VirtualSeoBulkCheckRequest {
    /** URLs to check (canonical paths) */
    urls: string[];
    /** Include debug info */
    includeDebug?: boolean;
}

export interface VirtualSeoBulkCheckResult {
    /** Results by URL */
    results: Record<string, VirtualSeoPageSummary | null>;
    /** URLs not found */
    notFound: string[];
    /** Execution metadata */
    meta: VirtualSeoSearchMeta;
}

export interface VirtualSeoInvalidateRequest {
    /** URLs to invalidate (empty = all) */
    urls?: string[];
    /** Invalidate by tags */
    tags?: string[];
    /** Invalidate by procedure IDs */
    procedureIds?: number[];
    /** Invalidate by location IDs */
    locationIds?: number[];
}

export interface VirtualSeoInvalidateResult {
    /** Invalidated URLs count */
    invalidatedUrls: number;
    /** Invalidated cache entries */
    invalidatedEntries: number;
    /** Revalidation triggered */
    revalidationTriggered: boolean;
    /** Errors encountered */
    errors: string[];
}

// ============================================================================
// API RESPONSE ENVELOPE
// ============================================================================

export interface VirtualSeoApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    requestId: string;
    meta?: {
        executionTimeMs: number;
        cacheStatus: CacheStatusType;
    };
}
