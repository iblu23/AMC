/**
 * SEO Quality Scoring Engine - Core Implementation
 * Enterprise-grade quality assessment with async processing
 *
 * AMC 21-System Architecture:
 * - System 9: SEO Intelligence Engine
 * - System 13: Content Quality & E-E-A-T Engine
 * - System 18: Analytics & Feedback Intelligence
 */

import { log } from '@/lib/logger';
import {
    QUALITY_SCORE_DIMENSIONS,
    SCORE_WEIGHTS,
    type QualityScoreDimension,
    type DimensionScore,
    type QualityAssessment,
    type QualityFlag,
    type DuplicateRiskAssessment,
    type AssessmentMeta,
    type ScoringInput,
    type ScoringPlugin,
    type ReviewStatus,
    getScoreTier,
    getIndexingRecommendation,
    getCrawlPriority,
    calculateWeightedScore,
    type QualityScoringConfig,
} from '@/lib/seoQualityScoring';
import {
    getVirtualSeoPageDetail,
    parseVirtualSeoUrl,
} from './virtualSeoExplorerService';
import { getCachedVirtualLocalSeoProcedurePage } from './localSeoVirtualCatalog';

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG: QualityScoringConfig = {
    version: '1.0.0',
    dimensions: Object.fromEntries(
        QUALITY_SCORE_DIMENSIONS.map((dim) => [
            dim,
            {
                enabled: true,
                weight: SCORE_WEIGHTS[dim],
                mlEnabled: false,
                thresholds: { excellent: 85, good: 70, fair: 50, poor: 30 },
            },
        ])
    ) as QualityScoringConfig['dimensions'],
    autoNoindexThreshold: 30,
    autoReviewThreshold: 70,
    queueConfig: {
        maxConcurrent: 10,
        maxRetries: 3,
        retryDelays: [1000, 5000, 15000],
        batchSize: 50,
    },
    caching: {
        ttlSeconds: 86400, // 24 hours
        staleWhileRevalidateSeconds: 3600,
    },
};

// ============================================================================
// CORE SCORING ENGINE
// ============================================================================

export async function assessQuality(input: ScoringInput): Promise<QualityAssessment> {
    const startTime = performance.now();
    const requestId = crypto.randomUUID();

    log.info('Quality assessment started', {
        requestId,
        url: input.url,
        locale: input.locale,
    });

    try {
        // Fetch page data if not provided
        const pageData = input.pageData || (await fetchPageData(input));

        // Run dimension scorers in parallel
        const dimensionResults = await Promise.all([
            scoreUniqueness(input, pageData),
            scoreLocalityDepth(input, pageData),
            scoreEeatCompleteness(input, pageData),
            scoreSchemaCompleteness(input, pageData),
            scoreContentRichness(input, pageData),
            scoreSemanticOverlap(input, pageData),
            scoreInternalLinking(input, pageData),
            scoreAiConfidence(input, pageData),
            scoreMedicalTrust(input, pageData),
        ]);

        // Filter out disabled dimensions
        const enabledDimensions = dimensionResults.filter(
            (d) => CONFIG.dimensions[d.dimension].enabled
        );

        // Calculate overall score
        const overallScore = calculateWeightedScore(enabledDimensions);
        const tier = getScoreTier(overallScore);

        // Generate flags
        const flags = generateQualityFlags(enabledDimensions, input, pageData);

        // Assess duplicate risk
        const duplicateRisk = await assessDuplicateRisk(input, pageData);

        // Build assessment
        const assessment: QualityAssessment = {
            id: requestId,
            url: input.url,
            procedureSlug: input.procedureSlug,
            locationSlug: input.locationSlug,
            locale: input.locale,
            overallScore,
            tier,
            indexingRecommendation: getIndexingRecommendation(overallScore),
            crawlPriority: getCrawlPriority(overallScore, tier),
            dimensions: enabledDimensions,
            flags,
            duplicateRisk,
            reviewStatus: determineReviewStatus(overallScore, flags),
            assessedAt: new Date().toISOString(),
            version: CONFIG.version,
            meta: {
                processingTimeMs: Math.round(performance.now() - startTime),
                cacheHit: false,
                aiAssisted: input.options.aiAssisted,
                scorerVersion: CONFIG.version,
            },
        };

        log.info('Quality assessment completed', {
            requestId,
            url: input.url,
            overallScore,
            tier,
            processingTimeMs: assessment.meta.processingTimeMs,
        });

        return assessment;
    } catch (error) {
        log.error('Quality assessment failed', {
            requestId,
            url: input.url,
            error: error instanceof Error ? error.message : String(error),
        });
        throw error;
    }
}

// ============================================================================
// DIMENSION SCORERS
// ============================================================================

async function scoreUniqueness(input: ScoringInput, pageData: unknown): Promise<DimensionScore> {
    const details: Record<string, unknown> = {};
    const flags: string[] = [];
    const recommendations: string[] = [];

    // Check content uniqueness indicators
    const contentLocation = (pageData as { contentLocation?: { ai_generated_content?: string; content_variant?: string } })?.contentLocation;
    const hasAiContent = !!contentLocation?.ai_generated_content;
    const hasOverride = !!contentLocation?.content_variant;

    // Base uniqueness score
    let score = 50;

    // AI-generated content bonus (if properly guided)
    if (hasAiContent) {
        score += 15;
        details.aiGenerated = true;
    }

    // Custom content override bonus
    if (hasOverride) {
        score += 20;
        details.customContent = true;
    }

    // Deductions for potential duplication
    if (!hasOverride && !hasAiContent) {
        score -= 20;
        flags.push('generic_template_content');
        recommendations.push('Add location-specific content override');
    }

    // Cap score
    score = Math.max(0, Math.min(100, score));

    return {
        dimension: 'uniqueness',
        score,
        weight: SCORE_WEIGHTS.uniqueness,
        weightedScore: Math.round(score * SCORE_WEIGHTS.uniqueness),
        details,
        flags,
        recommendations,
    };
}

async function scoreLocalityDepth(input: ScoringInput, pageData: unknown): Promise<DimensionScore> {
    const details: Record<string, unknown> = {};
    const flags: string[] = [];
    const recommendations: string[] = [];

    const location = (pageData as { location?: {
        parking_info?: string;
        public_transport_info?: string;
        accommodation_info?: string;
        nearby_landmarks?: string[];
        distance_from_clinic_km?: number;
    } })?.location;

    let score = 30; // Base score

    if (location) {
        // Check for local information depth
        const localSignals = [
            { field: 'parking_info', present: !!location.parking_info, weight: 15 },
            { field: 'public_transport', present: !!location.public_transport_info, weight: 15 },
            { field: 'accommodation', present: !!location.accommodation_info, weight: 10 },
            { field: 'landmarks', present: (location.nearby_landmarks?.length ?? 0) > 0, weight: 20 },
            { field: 'distance', present: location.distance_from_clinic_km !== null, weight: 10 },
        ];

        for (const signal of localSignals) {
            if (signal.present) {
                score += signal.weight;
                details[signal.field] = true;
            } else {
                recommendations.push(`Add ${signal.field} information`);
            }
        }
    }

    // Cap score
    score = Math.max(0, Math.min(100, score));

    if (score < 50) {
        flags.push('insufficient_local_signals');
    }

    return {
        dimension: 'locality_depth',
        score,
        weight: SCORE_WEIGHTS.locality_depth,
        weightedScore: Math.round(score * SCORE_WEIGHTS.locality_depth),
        details,
        flags,
        recommendations,
    };
}

async function scoreEeatCompleteness(input: ScoringInput, pageData: unknown): Promise<DimensionScore> {
    const details: Record<string, unknown> = {};
    const flags: string[] = [];
    const recommendations: string[] = [];

    const procedure = (pageData as { procedure?: {
        seo_title?: string;
        seo_description?: string;
        seo_keywords?: string;
        image_url?: string;
    } })?.procedure;

    const physicians = (pageData as { physicians?: unknown[] })?.physicians || [];

    let score = 30;

    // SEO metadata presence
    if (procedure?.seo_title) {
        score += 15;
        details.hasSeoTitle = true;
    } else {
        recommendations.push('Add SEO title');
    }

    if (procedure?.seo_description) {
        score += 15;
        details.hasSeoDescription = true;
    } else {
        recommendations.push('Add SEO description');
    }

    if (procedure?.seo_keywords) {
        score += 5;
        details.hasSeoKeywords = true;
    }

    // Image presence (E-E-A-T visual trust)
    if (procedure?.image_url) {
        score += 10;
        details.hasImage = true;
    } else {
        recommendations.push('Add procedure image');
    }

    // Physician association (medical authority)
    if (physicians.length > 0) {
        score += 25;
        details.physicianCount = physicians.length;
    } else {
        flags.push('no_associated_physicians');
        recommendations.push('Associate qualified physicians');
    }

    // Cap score
    score = Math.max(0, Math.min(100, score));

    return {
        dimension: 'eeat_completeness',
        score,
        weight: SCORE_WEIGHTS.eeat_completeness,
        weightedScore: Math.round(score * SCORE_WEIGHTS.eeat_completeness),
        details,
        flags,
        recommendations,
    };
}

async function scoreSchemaCompleteness(input: ScoringInput, pageData: unknown): Promise<DimensionScore> {
    const details: Record<string, unknown> = {};
    const flags: string[] = [];
    const recommendations: string[] = [];

    const faqs = (pageData as { faqs?: unknown[] })?.faqs || [];
    const physicians = (pageData as { physicians?: unknown[] })?.physicians || [];

    let score = 40;

    // MedicalProcedure schema (base requirement)
    details.hasMedicalProcedureSchema = true;
    score += 20;

    // FAQPage schema
    if (faqs.length > 0) {
        score += 20;
        details.hasFaqSchema = true;
        details.faqCount = faqs.length;
    } else {
        recommendations.push('Add FAQ content for FAQPage schema');
    }

    // Physician schema
    if (physicians.length > 0) {
        score += 20;
        details.hasPhysicianSchema = true;
    } else {
        recommendations.push('Add physician profiles for Physician schema');
    }

    // Cap score
    score = Math.max(0, Math.min(100, score));

    return {
        dimension: 'schema_completeness',
        score,
        weight: SCORE_WEIGHTS.schema_completeness,
        weightedScore: Math.round(score * SCORE_WEIGHTS.schema_completeness),
        details,
        flags,
        recommendations,
    };
}

async function scoreContentRichness(input: ScoringInput, pageData: unknown): Promise<DimensionScore> {
    const details: Record<string, unknown> = {};
    const flags: string[] = [];
    const recommendations: string[] = [];

    const procedure = (pageData as { procedure?: {
        description?: string;
        detailed_description?: string;
    } })?.procedure;

    const contentLocation = (pageData as { contentLocation?: {
        content_variant?: string;
        ai_generated_content?: string;
    } })?.contentLocation;

    // Calculate word counts
    const procedureWords = countWords(`${procedure?.description || ''} ${procedure?.detailed_description || ''}`);
    const localWords = countWords(`${contentLocation?.content_variant || ''} ${contentLocation?.ai_generated_content || ''}`);
    const totalWords = procedureWords + localWords;

    let score = 0;

    // Score based on content volume
    if (totalWords >= 500) score = 100;
    else if (totalWords >= 300) score = 85;
    else if (totalWords >= 150) score = 70;
    else if (totalWords >= 80) score = 50;
    else if (totalWords >= 50) score = 30;
    else score = 10;

    details.procedureWords = procedureWords;
    details.localWords = localWords;
    details.totalWords = totalWords;

    if (totalWords < 80) {
        flags.push('thin_content');
        recommendations.push('Expand content to at least 150 words');
    }

    return {
        dimension: 'content_richness',
        score,
        weight: SCORE_WEIGHTS.content_richness,
        weightedScore: Math.round(score * SCORE_WEIGHTS.content_richness),
        details,
        flags,
        recommendations,
    };
}

async function scoreSemanticOverlap(input: ScoringInput, pageData: unknown): Promise<DimensionScore> {
    // Semantic uniqueness - how distinct is this page from others
    // Simplified implementation - would use embeddings in production

    const contentLocation = (pageData as { contentLocation?: { content_variant?: string } })?.contentLocation;
    const hasUniqueContent = !!contentLocation?.content_variant;

    const score = hasUniqueContent ? 80 : 40;

    return {
        dimension: 'semantic_overlap',
        score,
        weight: SCORE_WEIGHTS.semantic_overlap,
        weightedScore: Math.round(score * SCORE_WEIGHTS.semantic_overlap),
        details: { hasUniqueContent },
        flags: hasUniqueContent ? [] : ['potential_semantic_duplication'],
        recommendations: hasUniqueContent ? [] : ['Add unique location-specific content'],
    };
}

async function scoreInternalLinking(input: ScoringInput, pageData: unknown): Promise<DimensionScore> {
    // Check internal linking potential
    const physicians = (pageData as { physicians?: unknown[] })?.physicians || [];
    const faqs = (pageData as { faqs?: unknown[] })?.faqs || [];

    let score = 40; // Base score

    // Linking opportunities
    if (physicians.length > 0) score += 30;
    if (faqs.length > 0) score += 20;

    // Cap
    score = Math.min(100, score);

    return {
        dimension: 'internal_linking',
        score,
        weight: SCORE_WEIGHTS.internal_linking,
        weightedScore: Math.round(score * SCORE_WEIGHTS.internal_linking),
        details: {
            physicianLinkingOpportunities: physicians.length,
            faqLinkingOpportunities: faqs.length,
        },
        flags: [],
        recommendations: score < 70 ? ['Add more internal linking opportunities'] : [],
    };
}

async function scoreAiConfidence(input: ScoringInput, pageData: unknown): Promise<DimensionScore> {
    const contentLocation = (pageData as { contentLocation?: {
        ai_generated_content?: string;
        ai_content_status?: string;
    } })?.contentLocation;

    const hasAiContent = !!contentLocation?.ai_generated_content;
    const aiStatus = contentLocation?.ai_content_status;

    let score = 50;

    if (hasAiContent) {
        score = 75;
        if (aiStatus === 'verified') score = 95;
        if (aiStatus === 'reviewed') score = 85;
    }

    return {
        dimension: 'ai_confidence',
        score,
        weight: SCORE_WEIGHTS.ai_confidence,
        weightedScore: Math.round(score * SCORE_WEIGHTS.ai_confidence),
        details: {
            hasAiContent,
            aiStatus,
        },
        flags: [],
        recommendations: [],
    };
}

async function scoreMedicalTrust(input: ScoringInput, pageData: unknown): Promise<DimensionScore> {
    interface PhysicianData {
        total_surgeries?: number;
        happy_patients_percent?: number;
        achievements?: string;
    }
    const physicians = ((pageData as { physicians?: PhysicianData[] })?.physicians) || [];

    let score = 40;

    // Medical authority indicators
    if (physicians.length > 0) {
        score += 20;

        // Check for trust signals
        const hasCredentials = physicians.some(p =>
            (p.total_surgeries ?? 0) > 0 ||
            (p.happy_patients_percent ?? 0) > 0 ||
            !!p.achievements
        );

        if (hasCredentials) {
            score += 30;
        }
    }

    // Cap
    score = Math.min(100, score);

    return {
        dimension: 'medical_trust',
        score,
        weight: SCORE_WEIGHTS.medical_trust,
        weightedScore: Math.round(score * SCORE_WEIGHTS.medical_trust),
        details: {
            physicianCount: physicians.length,
        },
        flags: score < 60 ? ['insufficient_medical_authority'] : [],
        recommendations: score < 60 ? ['Add physician credentials and achievements'] : [],
    };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

async function fetchPageData(input: ScoringInput): Promise<unknown> {
    const identifier = {
        canonicalPath: input.url,
        locale: input.locale,
        procedureSlug: input.procedureSlug,
        locationSlug: input.locationSlug,
    };

    try {
        const detail = await getVirtualSeoPageDetail(identifier, crypto.randomUUID(), false);
        if (!detail) {
            throw new Error('Page not found');
        }
        return {
            procedure: detail.page.procedure,
            location: detail.page.location,
            contentLocation: detail.page.contentLocation,
            faqs: detail.page.faqs,
            physicians: detail.page.physicians,
        };
    } catch (error) {
        log.warn('Failed to fetch page data for scoring', {
            url: input.url,
            error: error instanceof Error ? error.message : String(error),
        });
        return {};
    }
}

function countWords(text: string): number {
    return text.trim().split(/\s+/).filter(Boolean).length;
}

function generateQualityFlags(dimensions: DimensionScore[], input: ScoringInput, pageData: unknown): QualityFlag[] {
    const flags: QualityFlag[] = [];

    // Generate flags from dimension scores
    for (const dim of dimensions) {
        if (dim.score < 30) {
            flags.push({
                id: `${dim.dimension}-critical`,
                type: 'error',
                code: `${dim.dimension}_critical`,
                message: `${dim.dimension} score is critically low (${dim.score})`,
                dimension: dim.dimension,
                severity: 'critical',
                autoFixable: false,
                fixSuggestion: dim.recommendations[0],
            });
        } else if (dim.score < 50) {
            flags.push({
                id: `${dim.dimension}-warning`,
                type: 'warning',
                code: `${dim.dimension}_low`,
                message: `${dim.dimension} needs improvement (${dim.score})`,
                dimension: dim.dimension,
                severity: 'medium',
                autoFixable: false,
                fixSuggestion: dim.recommendations[0],
            });
        }
    }

    // Check for auto-noindex conditions
    const contentRichness = dimensions.find(d => d.dimension === 'content_richness');
    if (contentRichness && contentRichness.score < 20) {
        flags.push({
            id: 'auto-noindex-thin',
            type: 'error',
            code: 'auto_noindex_thin_content',
            message: 'Content too thin - auto noindex recommended',
            severity: 'high',
            autoFixable: false,
            fixSuggestion: 'Add substantial content or set noindex',
        });
    }

    return flags;
}

async function assessDuplicateRisk(input: ScoringInput, pageData: unknown): Promise<DuplicateRiskAssessment> {
    // Simplified duplicate risk assessment
    // In production, this would use embeddings and similarity search

    const contentLocation = (pageData as { contentLocation?: { content_variant?: string } })?.contentLocation;
    const hasUniqueContent = !!contentLocation?.content_variant;

    return {
        riskLevel: hasUniqueContent ? 'low' : 'medium',
        similarUrls: [],
        similarityScores: {},
        canonicalRecommendation: hasUniqueContent ? undefined : 'self',
    };
}

function determineReviewStatus(overallScore: number, flags: QualityFlag[]): ReviewStatus {
    if (overallScore < CONFIG.autoNoindexThreshold) {
        return 'pending'; // Needs review for noindex decision
    }

    if (overallScore < CONFIG.autoReviewThreshold) {
        return 'pending';
    }

    const criticalFlags = flags.filter(f => f.severity === 'critical');
    if (criticalFlags.length > 0) {
        return 'pending';
    }

    return 'auto_resolved';
}

// ============================================================================
// PLUGIN REGISTRY
// ============================================================================

const pluginRegistry: Map<string, ScoringPlugin> = new Map();

export function registerScoringPlugin(plugin: ScoringPlugin): void {
    pluginRegistry.set(plugin.id, plugin);
    log.info('Scoring plugin registered', { pluginId: plugin.id, name: plugin.name });
}

export function getScoringPlugin(id: string): ScoringPlugin | undefined {
    return pluginRegistry.get(id);
}

export function listScoringPlugins(): ScoringPlugin[] {
    return Array.from(pluginRegistry.values());
}

// ============================================================================
// EXPORTS
// ============================================================================

export { CONFIG };
export type { QualityScoringConfig };
