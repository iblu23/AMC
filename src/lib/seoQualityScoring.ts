/**
 * SEO Quality Scoring Engine - Type Definitions
 * Enterprise-grade quality assessment for virtual local SEO pages
 *
 * AMC 21-System Architecture:
 * - System 9: SEO Intelligence Engine
 * - System 13: Content Quality & E-E-A-T Engine
 * - System 18: Analytics & Feedback Intelligence
 */

// ============================================================================
// SCORING DIMENSIONS
// ============================================================================

export const QUALITY_SCORE_DIMENSIONS = [
    'uniqueness',
    'locality_depth',
    'eeat_completeness',
    'schema_completeness',
    'content_richness',
    'semantic_overlap',
    'internal_linking',
    'ai_confidence',
    'medical_trust',
] as const;

export type QualityScoreDimension = (typeof QUALITY_SCORE_DIMENSIONS)[number];

export const SCORE_WEIGHTS: Record<QualityScoreDimension, number> = {
    uniqueness: 0.15,
    locality_depth: 0.15,
    eeat_completeness: 0.15,
    schema_completeness: 0.10,
    content_richness: 0.15,
    semantic_overlap: 0.10,
    internal_linking: 0.10,
    ai_confidence: 0.05,
    medical_trust: 0.05,
};

// ============================================================================
// SCORE RANGES & TIERS
// ============================================================================

export type QualityScoreTier = 'excellent' | 'good' | 'fair' | 'poor' | 'critical';

export interface QualityScoreRange {
    min: number;
    max: number;
    tier: QualityScoreTier;
    label: string;
    color: string;
    action: 'index' | 'review' | 'improve' | 'noindex';
}

export const QUALITY_SCORE_RANGES: QualityScoreRange[] = [
    { min: 85, max: 100, tier: 'excellent', label: 'Excellent', color: '#10B981', action: 'index' },
    { min: 70, max: 84, tier: 'good', label: 'Good', color: '#3B82F6', action: 'index' },
    { min: 50, max: 69, tier: 'fair', label: 'Fair', color: '#F59E0B', action: 'review' },
    { min: 30, max: 49, tier: 'poor', label: 'Poor', color: '#EF4444', action: 'improve' },
    { min: 0, max: 29, tier: 'critical', label: 'Critical', color: '#7C3AED', action: 'noindex' },
];

// ============================================================================
// CRAWL PRIORITY TIERS
// ============================================================================

export type CrawlPriorityTier = 'critical' | 'high' | 'normal' | 'low' | 'none';

export interface CrawlPriorityConfig {
    tier: CrawlPriorityTier;
    dailyQuota: number;
    recrawlHours: number;
    label: string;
}

export const CRAWL_PRIORITY_CONFIGS: Record<CrawlPriorityTier, CrawlPriorityConfig> = {
    critical: { tier: 'critical', dailyQuota: 1000, recrawlHours: 4, label: 'Critical' },
    high: { tier: 'high', dailyQuota: 5000, recrawlHours: 12, label: 'High' },
    normal: { tier: 'normal', dailyQuota: 20000, recrawlHours: 24, label: 'Normal' },
    low: { tier: 'low', dailyQuota: 50000, recrawlHours: 72, label: 'Low' },
    none: { tier: 'none', dailyQuota: 0, recrawlHours: 0, label: 'None' },
};

// ============================================================================
// DIMENSION SCORES
// ============================================================================

export interface DimensionScore {
    dimension: QualityScoreDimension;
    score: number; // 0-100
    weight: number;
    weightedScore: number; // score * weight
    details: Record<string, unknown>;
    flags: string[];
    recommendations: string[];
}

// ============================================================================
// QUALITY ASSESSMENT RESULT
// ============================================================================

export interface QualityAssessment {
    /** Unique assessment ID */
    id: string;
    /** URL being assessed */
    url: string;
    /** Procedure slug */
    procedureSlug: string;
    /** Location slug */
    locationSlug: string;
    /** Locale */
    locale: string;
    /** Overall quality score (0-100) */
    overallScore: number;
    /** Quality tier */
    tier: QualityScoreTier;
    /** Indexing recommendation */
    indexingRecommendation: 'index' | 'noindex' | 'review';
    /** Crawl priority */
    crawlPriority: CrawlPriorityTier;
    /** Individual dimension scores */
    dimensions: DimensionScore[];
    /** Quality flags/warnings */
    flags: QualityFlag[];
    /** Duplicate risk assessment */
    duplicateRisk: DuplicateRiskAssessment;
    /** Editorial review status */
    reviewStatus: ReviewStatus;
    /** Assessment timestamp */
    assessedAt: string;
    /** Score version (for migrations) */
    version: string;
    /** Processing metadata */
    meta: AssessmentMeta;
}

export interface QualityFlag {
    id: string;
    type: 'warning' | 'error' | 'info' | 'opportunity';
    code: string;
    message: string;
    dimension?: QualityScoreDimension;
    severity: 'low' | 'medium' | 'high' | 'critical';
    autoFixable: boolean;
    fixSuggestion?: string;
}

export interface DuplicateRiskAssessment {
    riskLevel: 'none' | 'low' | 'medium' | 'high';
    similarUrls: string[];
    similarityScores: Record<string, number>;
    canonicalRecommendation?: string;
}

export type ReviewStatus =
    | 'pending'
    | 'in_review'
    | 'approved'
    | 'rejected'
    | 'escalated'
    | 'auto_resolved';

export interface AssessmentMeta {
    processingTimeMs: number;
    cacheHit: boolean;
    aiAssisted: boolean;
    mlModelVersion?: string;
    scorerVersion: string;
}

// ============================================================================
// SCORING JOB QUEUE
// ============================================================================

export type ScoringJobStatus =
    | 'pending'
    | 'queued'
    | 'processing'
    | 'completed'
    | 'failed'
    | 'cancelled'
    | 'retrying';

export interface ScoringJob {
    id: string;
    url: string;
    procedureSlug: string;
    locationSlug: string;
    locale: string;
    status: ScoringJobStatus;
    priority: number; // 1-10
    createdAt: string;
    startedAt?: string;
    completedAt?: string;
    error?: string;
    retryCount: number;
    maxRetries: number;
    assessmentId?: string;
    batchId?: string;
}

export interface ScoringBatch {
    id: string;
    name: string;
    description?: string;
    filters: ScoringBatchFilters;
    status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
    totalUrls: number;
    processedUrls: number;
    failedUrls: number;
    createdAt: string;
    startedAt?: string;
    completedAt?: string;
    createdBy: number;
}

export interface ScoringBatchFilters {
    locales?: string[];
    procedureSlugs?: string[];
    locationSlugs?: string[];
    minLastAssessed?: string; // ISO date - only score pages not assessed since this date
    onlyMissingScores?: boolean;
    urlPatterns?: string[];
    sampleSize?: number;
}

// ============================================================================
// EDITORIAL REVIEW QUEUE
// ============================================================================

export interface EditorialReviewItem {
    id: string;
    assessmentId: string;
    url: string;
    title: string;
    overallScore: number;
    flags: QualityFlag[];
    status: ReviewStatus;
    assignedTo?: number;
    assignedAt?: string;
    reviewedAt?: string;
    reviewNotes?: string;
    reviewDecision?: 'approve' | 'reject' | 'escalate' | 'request_changes';
    createdAt: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
}

// ============================================================================
// AGGREGATION & STATS
// ============================================================================

export interface QualityScoringStats {
    totalAssessed: number;
    byTier: Record<QualityScoreTier, number>;
    byIndexingRecommendation: Record<string, number>;
    byCrawlPriority: Record<CrawlPriorityTier, number>;
    averageScore: number;
    medianScore: number;
    scoreDistribution: number[]; // Histogram buckets
    pendingReviews: number;
    avgProcessingTimeMs: number;
    queueDepth: number;
    last24Hours: {
        assessed: number;
        avgScore: number;
    };
}

export interface DimensionStats {
    dimension: QualityScoreDimension;
    averageScore: number;
    minScore: number;
    maxScore: number;
    p50: number;
    p90: number;
    p95: number;
    byTier: Record<QualityScoreTier, number>;
}

// ============================================================================
// API REQUEST/RESPONSE TYPES
// ============================================================================

export interface TriggerScoringRequest {
    urls?: string[];
    batch?: ScoringBatchFilters;
    priority?: number;
    bypassCache?: boolean;
}

export interface TriggerScoringResponse {
    jobId?: string;
    batchId?: string;
    queuedUrls: number;
    estimatedCompletionTime?: string;
}

export interface GetAssessmentRequest {
    url?: string;
    assessmentId?: string;
    includeHistory?: boolean;
}

export interface ListAssessmentsRequest {
    filters?: {
        minScore?: number;
        maxScore?: number;
        tier?: QualityScoreTier;
        indexingRecommendation?: string;
        crawlPriority?: CrawlPriorityTier;
        hasFlags?: boolean;
        reviewStatus?: ReviewStatus;
    };
    pagination?: {
        limit: number;
        offset: number;
    };
    sort?: {
        field: 'score' | 'assessedAt' | 'tier' | 'crawlPriority';
        direction: 'asc' | 'desc';
    };
}

export interface ListAssessmentsResponse {
    assessments: QualityAssessment[];
    total: number;
    stats: QualityScoringStats;
}

export interface ReviewActionRequest {
    decision: 'approve' | 'reject' | 'escalate' | 'request_changes';
    notes?: string;
    autoApply?: boolean;
}

// ============================================================================
// EXTENSIBILITY - SCORING PLUGIN INTERFACE
// ============================================================================

export interface ScoringPlugin {
    id: string;
    name: string;
    version: string;
    dimensions: QualityScoreDimension[];
    score: (input: ScoringInput) => Promise<DimensionScore[]>;
    validate?: () => Promise<boolean>;
}

export interface ScoringInput {
    url: string;
    procedureSlug: string;
    locationSlug: string;
    locale: string;
    pageData?: {
        procedure?: unknown;
        location?: unknown;
        contentLocation?: unknown;
        faqs?: unknown[];
        physicians?: unknown[];
    };
    existingAssessment?: QualityAssessment;
    options: {
        useCache: boolean;
        aiAssisted: boolean;
        mlEnabled: boolean;
    };
}

// ============================================================================
// CONFIGURATION
// ============================================================================

export interface ScoringEngineConfig {
    version: string;
    dimensions: Record<
        QualityScoreDimension,
        {
            enabled: boolean;
            weight: number;
            mlEnabled: boolean;
            thresholds: {
                excellent: number;
                good: number;
                fair: number;
                poor: number;
            };
        }
    >;
    autoNoindexThreshold: number;
    autoReviewThreshold: number;
    queueConfig: {
        maxConcurrent: number;
        maxRetries: number;
        retryDelays: number[];
        batchSize: number;
    };
    caching: {
        ttlSeconds: number;
        staleWhileRevalidateSeconds: number;
    };
}

// Alias for backward compatibility
export type QualityScoringConfig = ScoringEngineConfig;

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

export function getScoreTier(score: number): QualityScoreTier {
    for (const range of QUALITY_SCORE_RANGES) {
        if (score >= range.min && score <= range.max) {
            return range.tier;
        }
    }
    return 'critical';
}

export function getScoreRange(score: number): QualityScoreRange | undefined {
    return QUALITY_SCORE_RANGES.find((r) => score >= r.min && score <= r.max);
}

export function calculateWeightedScore(dimensions: DimensionScore[]): number {
    return Math.round(
        dimensions.reduce((sum, d) => sum + d.weightedScore, 0)
    );
}

export function getIndexingRecommendation(score: number): 'index' | 'noindex' | 'review' {
    const range = getScoreRange(score);
    if (!range) return 'review';

    switch (range.action) {
        case 'index':
            return 'index';
        case 'noindex':
            return 'noindex';
        default:
            return 'review';
    }
}

export function getCrawlPriority(score: number, tier: QualityScoreTier): CrawlPriorityTier {
    if (tier === 'excellent') return 'high';
    if (tier === 'good') return 'normal';
    if (tier === 'fair') return 'low';
    return 'none';
}
