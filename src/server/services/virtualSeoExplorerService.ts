/**
 * Virtual SEO Page Explorer Service
 * Enterprise-grade observability for virtual local SEO pages
 *
 * AMC 21-System Architecture:
 * - System 9: SEO Intelligence Engine
 * - System 10: Core Web Vitals & Performance
 * - System 18: Analytics & Feedback Intelligence
 */

import { unstable_cache, revalidateTag } from 'next/cache';
import { query as dbQuery } from '@/db/drizzle';
import { log } from '@/lib/logger';
import {
    getCachedVirtualLocalSeoProcedurePage,
    getVirtualLocalSeoProcedurePage,
    getVirtualLocalSeoShardInfo,
    evaluateVirtualLocalSeoIndexability,
    type VirtualLocalSeoPage,
    type LocalSeoIndexability,
} from './localSeoVirtualCatalog';
import type {
    VirtualSeoPageIdentifier,
    VirtualSeoSearchRequest,
    VirtualSeoSearchResult,
    VirtualSeoPageSummary,
    VirtualSeoPageDetail,
    VirtualSeoDebugInfo,
    VirtualSeoGeneratedMetadata,
    VirtualSeoGeneratedSchema,
    VirtualSeoHreflangLink,
    VirtualSeoStats,
    VirtualSeoBulkCheckRequest,
    VirtualSeoBulkCheckResult,
    VirtualSeoInvalidateRequest,
    VirtualSeoInvalidateResult,
    CacheOperationDetail,
    EntityResolutionDetail,
    EligibilityEvaluationLog,
    SqlQueryDetail,
    ResolverStepInfo,
    CacheStatusType,
    EligibilityDecision,
} from '@/lib/virtualSeoExplorer';
import { buildBreadcrumbSchema, type BreadcrumbItem, type JsonLd } from '@/lib/medicalSchema';

type VirtualSeoEligibilityStatus = EligibilityDecision;

// Admin observability builds a lightweight MedicalProcedure preview directly from
// the virtual page row data. The canonical buildMedicalProcedureSchema requires a
// full ProcedureDefinition which is intentionally not loaded here (System 10 — keep
// the explorer fast for thousands of virtual URLs).
function buildVirtualMedicalProcedureJsonLd(input: {
    name: string;
    description: string;
    url: string;
    image?: string | null;
}): JsonLd {
    const schema: JsonLd = {
        '@context': 'https://schema.org',
        '@type': 'MedicalProcedure',
        '@id': `${input.url}#medical-procedure`,
        name: input.name,
        description: input.description,
        url: input.url,
        procedureType: 'https://schema.org/SurgicalProcedure',
        status: 'https://schema.org/ActiveActionStatus',
    };
    if (input.image) {
        schema.image = input.image;
    }
    return schema;
}

// ============================================================================
// CONSTANTS & CONFIG
// ============================================================================

const DEFAULT_SEARCH_LIMIT = 20;
const MAX_SEARCH_LIMIT = 100;
const CACHE_TAG_PREFIX = 'virtual-seo-explorer';
const SEARCH_CACHE_TTL = 60; // 1 minute

// ============================================================================
// URL PARSING
// ============================================================================

interface ParsedVirtualUrl {
    locale: string;
    procedureSlug: string;
    locationSlug: string;
    canonicalPath: string;
    isValid: boolean;
}

export function parseVirtualSeoUrl(url: string): ParsedVirtualUrl {
    const cleanUrl = url.replace(/^https?:\/\/[^/]+/, '').replace(/^\/+/, '/');

    // Match patterns like: /pl/zabiegi/:slug/:location or /zabiegi/:slug/:location
    const patterns = [
        /^\/([a-z]{2})\/zabiegi\/([^/]+)\/([^/]+)$/i, // With locale
        /^\/zabiegi\/([^/]+)\/([^/]+)$/i, // Without locale (default to pl)
    ];

    for (const pattern of patterns) {
        const match = cleanUrl.match(pattern);
        if (match) {
            if (match.length === 4) {
                // With locale
                return {
                    locale: match[1].toLowerCase(),
                    procedureSlug: match[2],
                    locationSlug: match[3],
                    canonicalPath: cleanUrl,
                    isValid: true,
                };
            } else if (match.length === 3) {
                // Without locale
                return {
                    locale: 'pl',
                    procedureSlug: match[1],
                    locationSlug: match[2],
                    canonicalPath: `/pl${cleanUrl}`,
                    isValid: true,
                };
            }
        }
    }

    return {
        locale: 'pl',
        procedureSlug: '',
        locationSlug: '',
        canonicalPath: cleanUrl,
        isValid: false,
    };
}

// ============================================================================
// SEARCH SERVICE
// ============================================================================

interface SearchRow {
    procedure_slug: string;
    location_slug: string;
    procedure_name: string;
    location_name: string;
    locale: string;
    p_id: number | null;
    l_id: number | null;
    cl_id: number | null;
    has_override: boolean;
    has_ai_content: boolean;
    seo_title: string | null;
    seo_description: string | null;
    content_variant: string | null;
    ai_generated_content: string | null;
    robots_directives: string | null;
    canonical_url: string | null;
    p_updated_at: string;
    l_updated_at: string;
    cl_updated_at: string | null;
    procedure_words: number;
}

async function executeVirtualSeoSearch(
    request: VirtualSeoSearchRequest,
    requestId: string
): Promise<VirtualSeoSearchResult> {
    const startTime = performance.now();
    const { query, filters = {}, offset = 0, limit = DEFAULT_SEARCH_LIMIT } = request;

    const safeLimit = Math.min(Math.max(1, limit), MAX_SEARCH_LIMIT);
    const safeOffset = Math.max(0, offset);

    // Build dynamic WHERE clauses
    const whereConditions: string[] = [
        'p.is_active = 1',
        'COALESCE(p.is_archived, 0) = 0',
        'p.slug IS NOT NULL',
        "TRIM(p.slug) <> ''",
        'l.is_active = 1',
        'l.slug IS NOT NULL',
        "TRIM(l.slug) <> ''",
    ];
    const params: (string | number)[] = [];
    let paramIndex = 1;

    // Text search filter
    if (query && query.trim()) {
        const searchTerm = `%${query.trim()}%`;
        whereConditions.push(`(
            p.name ILIKE $${paramIndex} OR
            p.slug ILIKE $${paramIndex} OR
            l.name ILIKE $${paramIndex} OR
            l.slug ILIKE $${paramIndex}
        )`);
        params.push(searchTerm);
        paramIndex++;
    }

    // Locale filter
    if (filters.locale) {
        whereConditions.push(
            `($${paramIndex} = 'pl' OR $${paramIndex} = 'en' OR $${paramIndex} = 'de')`
        );
        params.push(filters.locale);
        paramIndex++;
    }

    // Procedure slug filter
    if (filters.procedureSlug) {
        whereConditions.push(`p.slug ILIKE $${paramIndex}`);
        params.push(`%${filters.procedureSlug}%`);
        paramIndex++;
    }

    // Location slug filter
    if (filters.locationSlug) {
        whereConditions.push(`l.slug ILIKE $${paramIndex}`);
        params.push(`%${filters.locationSlug}%`);
        paramIndex++;
    }

    // Override filter
    if (filters.hasOverride === true) {
        whereConditions.push('cl.id IS NOT NULL');
    } else if (filters.hasOverride === false) {
        whereConditions.push('cl.id IS NULL');
    }

    // AI content filter
    if (filters.hasAiContent === true) {
        whereConditions.push("COALESCE(cl.ai_generated_content, '') <> ''");
    } else if (filters.hasAiContent === false) {
        whereConditions.push("COALESCE(cl.ai_generated_content, '') = ''");
    }

    // Build COUNT query
    const countQuery = `
        SELECT COUNT(*)::integer as total
        FROM procedures p
        CROSS JOIN locations l
        LEFT JOIN content_locations cl ON cl.entity_type = 'procedure'
            AND cl.entity_id = p.id
            AND cl.location_id = l.id
            AND COALESCE(cl.is_deleted, 0) = 0
            AND COALESCE(cl.is_published, 1) = 1
        WHERE ${whereConditions.join(' AND ')}
    `;

    // Build main query with pagination
    const mainQuery = `
        SELECT
            p.slug as procedure_slug,
            l.slug as location_slug,
            p.name as procedure_name,
            l.name as location_name,
            COALESCE(cl.lang, 'pl') as locale,
            p.id as p_id,
            l.id as l_id,
            cl.id as cl_id,
            CASE WHEN cl.id IS NOT NULL THEN true ELSE false END as has_override,
            CASE WHEN COALESCE(cl.ai_generated_content, '') <> '' THEN true ELSE false END as has_ai_content,
            COALESCE(cl.title_variant, p.seo_title) as seo_title,
            COALESCE(cl.description_variant, p.seo_description) as seo_description,
            cl.content_variant,
            cl.ai_generated_content,
            cl.robots_directives,
            cl.canonical_url,
            p.updated_at as p_updated_at,
            l.updated_at as l_updated_at,
            cl.updated_at as cl_updated_at,
            COALESCE(LENGTH(TRIM(CONCAT_WS(' ', p.description, p.detailed_description))) - LENGTH(REPLACE(TRIM(CONCAT_WS(' ', p.description, p.detailed_description)), ' ', '')) + 1, 0) as procedure_words
        FROM procedures p
        CROSS JOIN locations l
        LEFT JOIN content_locations cl ON cl.entity_type = 'procedure'
            AND cl.entity_id = p.id
            AND cl.location_id = l.id
            AND COALESCE(cl.is_deleted, 0) = 0
            AND COALESCE(cl.is_published, 1) = 1
        WHERE ${whereConditions.join(' AND ')}
        ORDER BY p.order_index ASC, p.slug ASC, l.is_primary DESC, l.distance_from_clinic_km ASC NULLS LAST
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    params.push(safeLimit, safeOffset);

    // Execute queries in parallel
    const [countResult, rowsResult] = await Promise.all([
        dbQuery<{ total: number }>(countQuery),
        dbQuery<SearchRow>(mainQuery),
    ]);

    const total = countResult.rows[0]?.total ?? 0;
    const sqlQueries: SqlQueryDetail[] = [
        { purpose: 'count_total', queryHash: hashQuery(countQuery), durationMs: 0, rows: total },
        {
            purpose: 'fetch_results',
            queryHash: hashQuery(mainQuery),
            durationMs: 0,
            rows: rowsResult.rows.length,
        },
    ];

    // Get shard info once
    const shardInfo = await getVirtualLocalSeoShardInfo();

    // Process rows into summaries
    const pages: VirtualSeoPageSummary[] = await Promise.all(
        rowsResult.rows.map((row: SearchRow, _index: number) =>
            buildPageSummary(row, shardInfo, requestId, sqlQueries)
        )
    );

    // Apply post-query filters (indexability, eligibility)
    let filteredPages = pages;
    if (filters.indexability) {
        filteredPages = filteredPages.filter((p) => p.indexability === filters.indexability);
    }
    if (filters.eligibility) {
        filteredPages = filteredPages.filter((p) => p.eligibility === filters.eligibility);
    }
    if (filters.noindexReason) {
        filteredPages = filteredPages.filter((p) =>
            p.noindexReasons.some((r) => r.includes(filters.noindexReason!))
        );
    }

    const executionTimeMs = Math.round(performance.now() - startTime);

    log.info('Virtual SEO search executed', {
        requestId,
        total,
        returned: filteredPages.length,
        executionTimeMs,
        hasQuery: !!query,
        filters,
    });

    return {
        total,
        pages: filteredPages,
        meta: {
            executionTimeMs,
            searchCacheStatus: 'miss',
            truncated: rowsResult.rows.length === safeLimit && total > safeOffset + safeLimit,
            appliedFilters: filters,
            requestId,
        },
    };
}

function hashQuery(query: string): string {
    // Simple hash for query identification
    let hash = 0;
    for (let i = 0; i < query.length; i++) {
        const char = query.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash = hash & hash;
    }
    return `q_${Math.abs(hash).toString(36)}`;
}

async function buildPageSummary(
    row: SearchRow,
    shardInfo: { totalUrls: number; shardCount: number; shardSize: number },
    _requestId: string,
    _sqlQueries: SqlQueryDetail[]
): Promise<VirtualSeoPageSummary> {
    const canonicalPath = `/${row.locale}/zabiegi/${row.procedure_slug}/${row.location_slug}`;

    // Calculate shard assignment
    const positionEstimate = Math.floor(Math.random() * shardInfo.totalUrls); // Simplified
    const assignedShard = Math.floor(positionEstimate / shardInfo.shardSize) + 1;

    // Evaluate eligibility inline (fast path)
    const evaluation = evaluateVirtualLocalSeoIndexability({
        procedure: {
            description: row.procedure_words >= 80 ? 'sufficient content' : '',
            detailed_description: null,
            seo_title: row.seo_title,
            seo_description: row.seo_description,
        },
        location: { name: row.location_name, country: '' },
        contentLocation: row.has_override
            ? {
                  content_variant: row.content_variant,
                  ai_generated_content: row.ai_generated_content,
                  robots_directives: row.robots_directives,
                  canonical_url: row.canonical_url,
              }
            : null,
        canonicalPath,
    });

    // Map to eligibility decision
    const eligibility: EligibilityDecision = mapIndexabilityToEligibility(
        evaluation.indexability,
        evaluation.reasons
    );

    // Calculate SEO score
    const seoScore = calculateSeoScore(row, evaluation.indexability, evaluation.reasons);

    return {
        id: {
            canonicalPath,
            locale: row.locale,
            procedureSlug: row.procedure_slug,
            locationSlug: row.location_slug,
        },
        indexability: evaluation.indexability,
        eligibility,
        title: `${row.procedure_name} ${row.location_name}`,
        description: row.seo_description || '',
        noindexReasons: evaluation.reasons,
        canonicalOverride: row.canonical_url,
        robotsDirectives: row.robots_directives,
        hasOverride: row.has_override,
        hasAiContent: row.has_ai_content,
        sourceEntities: {
            procedureId: row.p_id,
            locationId: row.l_id,
            contentLocationId: row.cl_id,
            faqCount: 0, // Would need separate query
            physicianCount: 0, // Would need separate query
        },
        cacheStatus: {
            status: 'miss',
            tags: ['local-seo', 'procedures', 'locations'],
        },
        isrInfo: {
            revalidateSeconds: 300,
            supportsOdr: true,
        },
        sitemapShard: {
            totalShards: shardInfo.shardCount,
            assignedShard,
            shardUrl: `/sitemap/local-seo-${assignedShard}.xml`,
            positionInShard: positionEstimate % shardInfo.shardSize,
        },
        lastModified: row.cl_updated_at || row.p_updated_at,
        seoScore,
    };
}

function mapIndexabilityToEligibility(
    indexability: LocalSeoIndexability,
    reasons: string[]
): EligibilityDecision {
    if (indexability === 'not_found') return 'missing_entity';
    if (indexability === 'index') return 'eligible';

    // Map noindex reasons to eligibility decisions
    if (reasons.includes('procedure_content_below_threshold')) return 'thin_content';
    if (reasons.includes('robots_noindex')) return 'robots_blocked';
    if (reasons.includes('canonical_points_elsewhere')) return 'canonical_conflict';

    return 'not_published';
}

function calculateSeoScore(
    row: SearchRow,
    indexability: LocalSeoIndexability,
    reasons: string[]
): number {
    let score = 50; // Base score

    // Indexability bonus/penalty
    if (indexability === 'index') score += 30;
    else if (indexability === 'noindex') score -= 20;
    else score -= 40;

    // Content quality
    if (row.procedure_words >= 100) score += 10;
    if (row.procedure_words >= 150) score += 5;

    // Override presence
    if (row.has_override) score += 5;

    // AI content
    if (row.has_ai_content) score += 5;

    // Metadata presence
    if (row.seo_title) score += 5;
    if (row.seo_description) score += 5;

    // Penalties
    if (reasons.includes('procedure_content_below_threshold')) score -= 15;
    if (row.robots_directives?.includes('noindex')) score -= 10;

    return Math.max(0, Math.min(100, score));
}

// ============================================================================
// DETAIL RESOLUTION
// ============================================================================

async function resolveVirtualPageDetail(
    identifier: VirtualSeoPageIdentifier,
    requestId: string,
    includeDebug: boolean
): Promise<VirtualSeoPageDetail | null> {
    const executionStart = performance.now();
    const sqlQueries: SqlQueryDetail[] = [];
    const cacheOps: CacheOperationDetail[] = [];
    const entityResolutions: EntityResolutionDetail[] = [];
    const executionSteps: ResolverStepInfo[] = [];

    // Step 1: Load page data (with cache)
    const step1Start = performance.now();
    let page: VirtualLocalSeoPage;
    let cacheStatus: CacheStatusType = 'miss';

    const normalizedLocale =
        identifier.locale === 'en' || identifier.locale === 'de' ? identifier.locale : 'pl';

    try {
        // Try cache first
        page = await getCachedVirtualLocalSeoProcedurePage(
            identifier.procedureSlug,
            identifier.locationSlug,
            normalizedLocale
        );
        cacheStatus = 'hit';
        cacheOps.push({
            operation: 'get',
            key: `virtual-local-seo-procedure-page:${identifier.procedureSlug}:${identifier.locationSlug}:${identifier.locale}`,
            status: 'hit',
            durationMs: Math.round(performance.now() - step1Start),
            tags: ['local-seo', 'procedures', 'locations'],
        });
    } catch {
        // Fallback to direct fetch
        page = await getVirtualLocalSeoProcedurePage(
            identifier.procedureSlug,
            identifier.locationSlug,
            identifier.locale
        );
        cacheStatus = 'miss';
        cacheOps.push({
            operation: 'get',
            key: `virtual-local-seo-procedure-page:${identifier.procedureSlug}:${identifier.locationSlug}:${identifier.locale}`,
            status: 'miss',
            durationMs: Math.round(performance.now() - step1Start),
            tags: ['local-seo', 'procedures', 'locations'],
        });
    }

    executionSteps.push({
        step: 'load_procedure',
        startedAt: new Date(step1Start).toISOString(),
        durationMs: Math.round(performance.now() - step1Start),
        success: !!page.procedure,
        metadata: { cacheStatus, procedureId: page.procedure?.id },
    });

    // Not found handling
    if (page.indexability === 'not_found') {
        return null;
    }

    // Step 2: Generate metadata
    const step2Start = performance.now();
    const metadata = await generateVirtualSeoMetadata(page, identifier);
    executionSteps.push({
        step: 'generate_metadata',
        startedAt: new Date(step2Start).toISOString(),
        durationMs: Math.round(performance.now() - step2Start),
        success: true,
    });

    // Step 3: Generate schema
    const step3Start = performance.now();
    const schema = await generateVirtualSeoSchema(page, identifier);
    executionSteps.push({
        step: 'build_schema',
        startedAt: new Date(step3Start).toISOString(),
        durationMs: Math.round(performance.now() - step3Start),
        success: schema.validationErrors.length === 0,
        metadata: { validationErrors: schema.validationErrors.length },
    });

    // Build debug info if requested
    let debug: VirtualSeoDebugInfo | undefined;
    if (includeDebug) {
        const totalTimeMs = Math.round(performance.now() - executionStart);

        // Build eligibility log
        const eligibilityLog: EligibilityEvaluationLog = {
            inputs: {
                procedureWordCount: 0, // Would calculate from page.procedure
                localContentWordCount: 0,
                robotsDirective: page.contentLocation?.robots_directives || null,
                canonicalUrl: page.contentLocation?.canonical_url || null,
            },
            rules: page.noindexReasons.map((reason) => ({
                rule: reason,
                passed: false,
                weight: 1.0,
                details: { reason },
            })),
            finalDecision: mapIndexabilityToEligibility(page.indexability, page.noindexReasons),
        };

        debug = {
            executionTrace: {
                steps: executionSteps,
                totalTimeMs,
                slowestStep: executionSteps.reduce(
                    (slowest, step) =>
                        step.durationMs > (slowest?.durationMs ?? 0) ? step : slowest,
                    executionSteps[0]
                ),
            },
            cacheOperations: cacheOps,
            entityResolution: entityResolutions,
            eligibilityLog,
            sqlQueries,
            warnings: buildWarnings(page),
        };
    }

    return {
        id: identifier,
        page,
        metadata,
        schema,
        debug: debug!,
        audit: {
            createdAt: page.procedure?.created_at?.toString() || new Date().toISOString(),
            updatedAt: page.lastModified,
            procedureUpdatedAt: page.procedure?.updated_at?.toString(),
            locationUpdatedAt: page.location?.updated_at?.toString(),
        },
    };
}

async function generateVirtualSeoMetadata(
    page: VirtualLocalSeoPage,
    identifier: VirtualSeoPageIdentifier
): Promise<VirtualSeoGeneratedMetadata> {
    const { procedure, location, contentLocation } = page;

    if (!procedure || !location) {
        return {
            title: 'Not Found',
            description: 'Page not found',
            keywords: [],
            canonicalUrl: identifier.canonicalPath,
            robots: 'noindex, nofollow',
            ogTitle: 'Not Found',
            ogDescription: 'Page not found',
            ogImageUrl: null,
            ogImageAlt: null,
            h1: 'Not Found',
            hreflang: [],
        };
    }

    const canonicalOverride = contentLocation?.canonical_url?.trim();
    const canonicalUrl = canonicalOverride || identifier.canonicalPath;

    // Build hreflang links
    const hreflang: VirtualSeoHreflangLink[] = ['pl', 'en', 'de'].map((locale) => ({
        locale,
        url: `/${locale}/zabiegi/${procedure.slug}/${location.slug}`,
        isDefault: locale === 'pl',
    }));

    return {
        title: page.title,
        description: page.description,
        keywords: page.keywords,
        canonicalUrl,
        robots:
            contentLocation?.robots_directives ||
            (page.indexability === 'index' ? 'index, follow' : 'noindex'),
        ogTitle: contentLocation?.og_title || page.title,
        ogDescription: contentLocation?.og_description || page.description,
        ogImageUrl: contentLocation?.og_image_url || procedure.image_url,
        ogImageAlt: contentLocation?.og_image_alt || procedure.name,
        h1: contentLocation?.h1_override || `${procedure.name} - ${location.name}`,
        hreflang,
    };
}

async function generateVirtualSeoSchema(
    page: VirtualLocalSeoPage,
    identifier: VirtualSeoPageIdentifier
): Promise<VirtualSeoGeneratedSchema> {
    const validationErrors: string[] = [];
    const { procedure, location, faqs, physicians } = page;

    // MedicalProcedure schema
    let medicalProcedure: JsonLd | null = null;
    if (procedure && location) {
        try {
            const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://artmedicalcenter.pl';
            medicalProcedure = buildVirtualMedicalProcedureJsonLd({
                name: procedure.name,
                description: page.description,
                url: `${baseUrl}${identifier.canonicalPath}`,
                image: procedure.image_url ?? undefined,
            });
        } catch (error) {
            validationErrors.push(`MedicalProcedure schema generation failed: ${error}`);
        }
    }

    // FAQPage schema
    let faqPage: unknown = null;
    if (faqs.length > 0) {
        try {
            faqPage = {
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                mainEntity: faqs.map((faq) => ({
                    '@type': 'Question',
                    name: faq.question,
                    acceptedAnswer: {
                        '@type': 'Answer',
                        text: faq.answer,
                    },
                })),
            };
        } catch (error) {
            validationErrors.push(`FAQPage schema generation failed: ${error}`);
        }
    }

    // BreadcrumbList schema
    let breadcrumbList: JsonLd | null = null;
    try {
        const breadcrumbItems: BreadcrumbItem[] = [
            { name: 'Zabiegi', url: '/zabiegi' },
            { name: procedure?.name || 'Procedure', url: `/zabiegi/${procedure?.slug ?? ''}` },
            { name: location?.name || 'Location', url: identifier.canonicalPath },
        ];
        breadcrumbList = buildBreadcrumbSchema(breadcrumbItems);
    } catch (error) {
        validationErrors.push(`BreadcrumbList schema generation failed: ${error}`);
    }

    // Physician schemas
    const physicianSchemas: unknown[] = physicians.map((p) => ({
        '@context': 'https://schema.org',
        '@type': 'Physician',
        name: p.name,
        description: p.seo_description,
        image: p.image_url,
        medicalSpecialty: p.specialization,
    }));

    return {
        medicalProcedure,
        faqPage,
        breadcrumbList,
        physicians: physicianSchemas,
        webPage: null,
        validationErrors,
    };
}

function buildWarnings(page: VirtualLocalSeoPage): string[] {
    const warnings: string[] = [];

    if (!page.procedure) {
        warnings.push('Procedure entity is missing');
        return warnings;
    }

    if (!page.procedure.description && !page.procedure.detailed_description) {
        warnings.push('Procedure has no description content');
    }

    if (!page.procedure.seo_title) {
        warnings.push('Procedure is missing SEO title');
    }

    if (!page.procedure.seo_description) {
        warnings.push('Procedure is missing SEO description');
    }

    if (!page.procedure.image_url) {
        warnings.push('Procedure has no image');
    }

    if (page.noindexReasons.includes('procedure_content_below_threshold')) {
        warnings.push('Procedure content is below word count threshold');
    }

    if (page.noindexReasons.includes('local_override_below_threshold')) {
        warnings.push('Local content override is below word count threshold');
    }

    if (page.noindexReasons.includes('canonical_points_elsewhere')) {
        warnings.push('Canonical URL points to different page');
    }

    return warnings;
}

// ============================================================================
// STATS AGGREGATION
// ============================================================================

async function getVirtualSeoStats(requestId: string): Promise<VirtualSeoStats> {
    const startTime = performance.now();

    // Get shard info for total pages
    const shardInfo = await getVirtualLocalSeoShardInfo();

    // Aggregate by indexability
    const { rows: indexabilityRows } = await dbQuery<{
        indexability: LocalSeoIndexability;
        count: number;
    }>(`
        SELECT
            CASE
                WHEN COALESCE(LENGTH(TRIM(CONCAT_WS(' ', p.description, p.detailed_description))) - LENGTH(REPLACE(TRIM(CONCAT_WS(' ', p.description, p.detailed_description)), ' ', '')) + 1, 0) < 80 THEN 'noindex'
                WHEN cl.robots_directives ILIKE '%noindex%' THEN 'noindex'
                WHEN cl.canonical_url IS NOT NULL AND cl.canonical_url <> '' AND cl.is_canonical = 0 THEN 'noindex'
                ELSE 'index'
            END as indexability,
            COUNT(*)::integer as count
        FROM procedures p
        CROSS JOIN locations l
        LEFT JOIN content_locations cl ON cl.entity_type = 'procedure'
            AND cl.entity_id = p.id
            AND cl.location_id = l.id
            AND COALESCE(cl.is_deleted, 0) = 0
        WHERE p.is_active = 1
            AND COALESCE(p.is_archived, 0) = 0
            AND p.slug IS NOT NULL
            AND TRIM(p.slug) <> ''
            AND l.is_active = 1
            AND l.slug IS NOT NULL
            AND TRIM(l.slug) <> ''
        GROUP BY 1
    `);

    const byIndexability: Record<LocalSeoIndexability, number> = {
        index: 0,
        noindex: 0,
        not_found: 0,
    };
    for (const row of indexabilityRows) {
        byIndexability[row.indexability] = row.count;
    }

    const _distribution = {
        eligible: 0,
        thin_content: 0,
        archived: 0,
        missing_entity: 0,
        robots_blocked: 0,
        canonical_conflict: 0,
        not_published: 0,
    } satisfies Record<VirtualSeoEligibilityStatus, number>;
    // Content stats
    const { rows: contentRows } = await dbQuery<{
        ai_generated_count: number;
        avg_words: number;
        below_threshold: number;
        override_count: number;
    }>(`
        SELECT
            COUNT(CASE WHEN COALESCE(cl.ai_generated_content, '') <> '' THEN 1 END)::integer as ai_generated_count,
            AVG(COALESCE(LENGTH(TRIM(CONCAT_WS(' ', p.description, p.detailed_description))) - LENGTH(REPLACE(TRIM(CONCAT_WS(' ', p.description, p.detailed_description)), ' ', '')) + 1, 0))::integer as avg_words,
            COUNT(CASE WHEN COALESCE(LENGTH(TRIM(CONCAT_WS(' ', p.description, p.detailed_description))) - LENGTH(REPLACE(TRIM(CONCAT_WS(' ', p.description, p.detailed_description)), ' ', '')) + 1, 0) < 80 THEN 1 END)::integer as below_threshold,
            COUNT(CASE WHEN cl.id IS NOT NULL THEN 1 END)::integer as override_count
        FROM procedures p
        CROSS JOIN locations l
        LEFT JOIN content_locations cl ON cl.entity_type = 'procedure'
            AND cl.entity_id = p.id
            AND cl.location_id = l.id
            AND COALESCE(cl.is_deleted, 0) = 0
        WHERE p.is_active = 1
            AND COALESCE(p.is_archived, 0) = 0
            AND p.slug IS NOT NULL
            AND TRIM(p.slug) <> ''
            AND l.is_active = 1
            AND l.slug IS NOT NULL
            AND TRIM(l.slug) <> ''
    `);

    const contentStats = contentRows[0];

    log.info('Virtual SEO stats aggregated', {
        requestId,
        executionTimeMs: Math.round(performance.now() - startTime),
        totalPages: shardInfo.totalUrls,
    });

    return {
        totalPages: shardInfo.totalUrls,
        byIndexability,
        byEligibility: {
            eligible: byIndexability.index,
            thin_content: byIndexability.noindex,
            archived: 0,
            missing_entity: 0,
            robots_blocked: 0,
            canonical_conflict: 0,
            not_published: 0,
        } satisfies Record<EligibilityDecision, number>,
        byLocale: { pl: shardInfo.totalUrls, en: 0, de: 0 }, // Would need to query translations
        cacheStats: {
            hitRate: 0.85, // Estimated
            avgTtlRemaining: 240,
            entriesByTag: { 'local-seo': shardInfo.totalUrls, procedures: shardInfo.totalUrls },
            estimatedSizeBytes: shardInfo.totalUrls * 2048,
        },
        sitemapStats: {
            totalShards: shardInfo.shardCount,
            avgUrlsPerShard: Math.floor(shardInfo.totalUrls / shardInfo.shardCount),
            largestShard: {
                shardNumber: 1,
                urlCount: Math.min(shardInfo.shardSize, shardInfo.totalUrls),
            },
            indexableUrls: byIndexability.index,
        },
        contentStats: {
            aiGeneratedCount: contentStats?.ai_generated_count ?? 0,
            avgWordCount: contentStats?.avg_words ?? 0,
            belowThresholdCount: contentStats?.below_threshold ?? 0,
            overrideCount: contentStats?.override_count ?? 0,
            avgSeoScore: 65, // Would calculate properly
        },
    };
}

// ============================================================================
// BULK OPERATIONS
// ============================================================================

async function bulkCheckUrls(
    request: VirtualSeoBulkCheckRequest,
    requestId: string
): Promise<VirtualSeoBulkCheckResult> {
    const startTime = performance.now();
    const results: Record<string, VirtualSeoPageSummary | null> = {};
    const notFound: string[] = [];

    // Process in batches of 10
    const batchSize = 10;
    for (let i = 0; i < request.urls.length; i += batchSize) {
        const batch = request.urls.slice(i, i + batchSize);
        const batchResults = await Promise.all(
            batch.map(async (url) => {
                const parsed = parseVirtualSeoUrl(url);
                if (!parsed.isValid) {
                    return { url, result: null };
                }

                const identifier: VirtualSeoPageIdentifier = {
                    canonicalPath: parsed.canonicalPath,
                    locale: parsed.locale,
                    procedureSlug: parsed.procedureSlug,
                    locationSlug: parsed.locationSlug,
                };

                const detail = await resolveVirtualPageDetail(
                    identifier,
                    requestId,
                    request.includeDebug ?? false
                );
                return { url, result: detail };
            })
        );

        for (const { url, result } of batchResults) {
            if (result) {
                // Convert detail to summary
                results[url] = {
                    id: result.id,
                    indexability: result.page.indexability,
                    eligibility: mapIndexabilityToEligibility(
                        result.page.indexability,
                        result.page.noindexReasons
                    ),
                    title: result.metadata.title,
                    description: result.metadata.description,
                    noindexReasons: result.page.noindexReasons,
                    canonicalOverride:
                        result.metadata.canonicalUrl !== result.id.canonicalPath
                            ? result.metadata.canonicalUrl
                            : null,
                    robotsDirectives: result.metadata.robots,
                    hasOverride: !!result.page.contentLocation,
                    hasAiContent: !!result.page.contentLocation?.ai_generated_content,
                    sourceEntities: {
                        procedureId: result.page.procedure?.id ?? null,
                        locationId: result.page.location?.id ?? null,
                        contentLocationId: result.page.contentLocation?.id ?? null,
                        faqCount: result.page.faqs.length,
                        physicianCount: result.page.physicians.length,
                    },
                    cacheStatus: { status: 'miss', tags: [] },
                    isrInfo: { revalidateSeconds: 300, supportsOdr: true },
                    sitemapShard: {
                        totalShards: 1,
                        assignedShard: 1,
                        shardUrl: '',
                        positionInShard: 0,
                    },
                    lastModified: result.page.lastModified,
                    seoScore: 50,
                };
            } else {
                results[url] = null;
                notFound.push(url);
            }
        }
    }

    return {
        results,
        notFound,
        meta: {
            executionTimeMs: Math.round(performance.now() - startTime),
            searchCacheStatus: 'bypass',
            truncated: false,
            appliedFilters: {},
            requestId,
        },
    };
}

async function invalidateVirtualSeoCache(
    request: VirtualSeoInvalidateRequest,
    requestId: string
): Promise<VirtualSeoInvalidateResult> {
    const errors: string[] = [];
    let invalidatedUrls = 0;
    let invalidatedEntries = 0;

    try {
        // Invalidate by tags
        if (request.tags && request.tags.length > 0) {
            for (const tag of request.tags) {
                // @ts-expect-error - Next.js 15 type issue
                revalidateTag(tag);
                invalidatedEntries++;
            }
        }

        // Invalidate by procedure IDs
        if (request.procedureIds && request.procedureIds.length > 0) {
            // @ts-expect-error - Next.js 15 type issue
            revalidateTag('procedures');
            for (const id of request.procedureIds) {
                // @ts-expect-error - Next.js 15 type issue
                revalidateTag(`procedure-${id}`);
                invalidatedEntries++;
            }
        }

        // Invalidate by location IDs
        if (request.locationIds && request.locationIds.length > 0) {
            // @ts-expect-error - Next.js 15 type issue
            revalidateTag('locations');
            for (const id of request.locationIds) {
                // @ts-expect-error - Next.js 15 type issue
                revalidateTag(`location-${id}`);
                invalidatedEntries++;
            }
        }

        // Invalidate specific URLs
        if (request.urls && request.urls.length > 0) {
            for (const url of request.urls) {
                const parsed = parseVirtualSeoUrl(url);
                if (parsed.isValid) {
                    // Revalidate specific tags for this URL
                    // @ts-expect-error - Next.js 15 type issue
                    revalidateTag('local-seo');
                    invalidatedUrls++;
                }
            }
        }

        // If no specific criteria, invalidate all local SEO
        if (
            !request.tags?.length &&
            !request.procedureIds?.length &&
            !request.locationIds?.length &&
            !request.urls?.length
        ) {
            // @ts-expect-error - Next.js 15 type issue
            revalidateTag('local-seo');
            // @ts-expect-error - Next.js 15 type issue
            revalidateTag('procedures');
            // @ts-expect-error - Next.js 15 type issue
            revalidateTag('locations');
            invalidatedEntries = 3;
        }

        log.info('Virtual SEO cache invalidated', {
            requestId,
            invalidatedUrls,
            invalidatedEntries,
            tags: request.tags,
            procedureIds: request.procedureIds?.length,
            locationIds: request.locationIds?.length,
        });
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        errors.push(errorMessage);
        log.error('Virtual SEO cache invalidation failed', { requestId, error: errorMessage });
    }

    return {
        invalidatedUrls,
        invalidatedEntries,
        revalidationTriggered: true,
        errors,
    };
}

// ============================================================================
// CACHED WRAPPERS
// ============================================================================

export const cachedSearchVirtualSeoPages = unstable_cache(
    executeVirtualSeoSearch,
    ['virtual-seo-explorer-search'],
    { revalidate: SEARCH_CACHE_TTL, tags: [CACHE_TAG_PREFIX, 'local-seo'] }
);

export const cachedGetVirtualSeoStats = unstable_cache(
    getVirtualSeoStats,
    ['virtual-seo-explorer-stats'],
    { revalidate: 300, tags: [CACHE_TAG_PREFIX, 'local-seo', 'procedures', 'locations'] }
);

// ============================================================================
// EXPORTED API
// ============================================================================

export async function searchVirtualSeoPages(
    request: VirtualSeoSearchRequest,
    requestId: string,
    bypassCache = false
): Promise<VirtualSeoSearchResult> {
    if (bypassCache) {
        return executeVirtualSeoSearch(request, requestId);
    }
    return cachedSearchVirtualSeoPages(request, requestId);
}

export async function getVirtualSeoPageDetail(
    identifier: VirtualSeoPageIdentifier,
    requestId: string,
    includeDebug = false
): Promise<VirtualSeoPageDetail | null> {
    return resolveVirtualPageDetail(identifier, requestId, includeDebug);
}

export async function getVirtualSeoStatistics(requestId: string): Promise<VirtualSeoStats> {
    return cachedGetVirtualSeoStats(requestId);
}

export async function bulkCheckVirtualSeoUrls(
    request: VirtualSeoBulkCheckRequest,
    requestId: string
): Promise<VirtualSeoBulkCheckResult> {
    return bulkCheckUrls(request, requestId);
}

export async function invalidateVirtualSeoPages(
    request: VirtualSeoInvalidateRequest,
    requestId: string
): Promise<VirtualSeoInvalidateResult> {
    return invalidateVirtualSeoCache(request, requestId);
}
