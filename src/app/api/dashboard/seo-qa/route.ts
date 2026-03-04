import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import { query, error } from '@/db/drizzle';
import { getSiteUrlForLocale } from '@/lib/seoConfig';
import { detectDuplicateContent, updateIndexationStatus } from '@/lib/seoQuality';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type JwtPayload = {
    id: number;
    email: string;
    role: string;
    iat?: number;
    exp?: number;
};

type ContentLocationRow = {
    id: number;
    entity_type: string;
    entity_id: number;
    location_id: number;
    canonical_url: string | null;
    title_variant: string | null;
    description_variant: string | null;
    ai_generated_content: string | null;
    ai_content_status: string | null;
    location_slug: string;
    location_name: string;
    procedure_slug: string;
    procedure_name: string;
};

type IndexationRow = {
    url: string;
    entity_type: string | null;
    entity_id: number | null;
    location_id: number | null;
    is_indexed: number | null;
    crawl_status: string | null;
    http_status: number | null;
    has_issues: number | null;
    issues: unknown;
    gsc_impressions: number | null;
    gsc_clicks: number | null;
    gsc_position: string | number | null;
    last_checked_at: string | null;
    last_crawled_at: string | null;
};

type TrafficRow = {
    path: string;
    sessions: string | number;
    views: string | number;
    conversions: string | number;
};

type DuplicateRow = {
    id: number;
    canonical_url: string;
    duplicate_urls: unknown;
    similarity_score: string | number;
    resolved_at: string | null;
};

type SsrCheckResult = {
    url: string;
    statusCode: number | null;
    hasMedicalClinicSchema: boolean;
    hasOpenGraph: boolean;
    hasHreflangSet: boolean;
    hasCanonical: boolean;
    errors: string[];
};

type DbErrorLike = {
    code?: string;
    message?: string;
};

function isOptionalSchemaError(input: unknown): input is DbErrorLike {
    if (!input || typeof input !== 'object') {
        return false;
    }

    const dbError = input as DbErrorLike;
    if (dbError.code === '42P01' || dbError.code === '42703') {
        return true;
    }

    if (typeof dbError.message === 'string') {
        return (
            dbError.message.includes('does not exist') ||
            dbError.message.includes('undefined column')
        );
    }

    return false;
}

async function queryOptionalRows<T extends Record<string, unknown>>(
    sql: string,
    params: unknown[],
    context: string,
    requestId: string
): Promise<T[]> {
    try {
        const { rows } = await query<T>(sql, params);
        return rows;
    } catch (queryError) {
        if (isOptionalSchemaError(queryError)) {
            const dbError = queryError as DbErrorLike;
            log.warn('SEO QA optional dataset unavailable', {
                requestId,
                route: '/api/dashboard/seo-qa',
                context,
                code: dbError.code ?? 'unknown',
                error: dbError.message ?? 'Unknown error',
            });
            return [];
        }

        throw queryError;
    }
}

function getJwtSecret(): string | null {
    const secret = process.env.JWT_SECRET;
    if (secret) return secret;
    if (process.env.NODE_ENV !== 'production') {
        return 'dev-only-insecure-fallback-do-not-use-in-production';
    }
    return null;
}

function getBearerToken(request: NextRequest): string | null {
    const auth = request.headers.get('authorization');
    if (!auth) return null;
    const [scheme, token] = auth.split(' ');
    if (scheme !== 'Bearer' || !token) return null;
    return token;
}

function getCookieToken(request: NextRequest): string | null {
    const cookieHeader = request.headers.get('cookie') ?? '';
    const cookies = cookieHeader
        .split(';')
        .map((item) => item.trim())
        .filter(Boolean);

    for (const cookie of cookies) {
        const [name, ...valueParts] = cookie.split('=');
        if (name === 'admin_token') {
            return decodeURIComponent(valueParts.join('='));
        }
    }

    return null;
}

function getAuthToken(request: NextRequest): string | null {
    return getBearerToken(request) ?? getCookieToken(request);
}

function parseNumber(value: string | number | null | undefined): number {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') return Number.parseFloat(value) || 0;
    return 0;
}

function parseLimit(request: NextRequest): number {
    const value = request.nextUrl.searchParams.get('limit');
    const parsed = Number.parseInt(value ?? '50', 10);
    if (!Number.isFinite(parsed)) return 50;
    return Math.max(10, Math.min(parsed, 200));
}

function parseBooleanFlag(request: NextRequest, key: string): boolean {
    const value = request.nextUrl.searchParams.get(key);
    return value === '1' || value === 'true' || value === 'yes';
}

function normalizePath(path: string | null | undefined): string {
    if (!path) return '';
    const withoutQuery = path.split('?')[0] || '';
    const localeStripped = withoutQuery.replace(/^\/(pl|en|de)(?=\/|$)/, '');
    if (!localeStripped.startsWith('/')) {
        return `/${localeStripped}`;
    }
    return localeStripped;
}

function extractIssues(issues: unknown): string[] {
    if (!issues) return [];
    if (Array.isArray(issues)) {
        return issues
            .map((item) => {
                if (typeof item === 'string') return item;
                if (item && typeof item === 'object') {
                    const value = (item as Record<string, unknown>).message;
                    return typeof value === 'string' ? value : null;
                }
                return null;
            })
            .filter((item): item is string => Boolean(item));
    }

    if (typeof issues === 'string') {
        return [issues];
    }

    return [];
}

function buildLocalizedUrl(locale: 'pl' | 'en' | 'de', canonicalPath: string): string {
    const base = getSiteUrlForLocale(locale);
    const normalized = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
    return `${base}/${locale}${normalized}`.replace(/([^:]\/)\/+/, '$1');
}

async function fetchHtml(url: string): Promise<{ statusCode: number | null; html: string | null }> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);

    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'User-Agent': 'AMC-SEO-QA-Bot/1.0',
                Accept: 'text/html',
            },
            signal: controller.signal,
            cache: 'no-store',
        });

        const html = await response.text();
        return { statusCode: response.status, html };
    } catch {
        return { statusCode: null, html: null };
    } finally {
        clearTimeout(timeoutId);
    }
}

function evaluateSsrMetadata(
    url: string,
    statusCode: number | null,
    html: string | null
): SsrCheckResult {
    if (!html) {
        return {
            url,
            statusCode,
            hasMedicalClinicSchema: false,
            hasOpenGraph: false,
            hasHreflangSet: false,
            hasCanonical: false,
            errors: ['Failed to fetch SSR HTML'],
        };
    }

    const hasMedicalClinicSchema = /"@type"\s*:\s*"MedicalClinic"/i.test(html);
    const hasOgTitle = /<meta[^>]+property=["']og:title["'][^>]*>/i.test(html);
    const hasOgDescription = /<meta[^>]+property=["']og:description["'][^>]*>/i.test(html);
    const hasOgUrl = /<meta[^>]+property=["']og:url["'][^>]*>/i.test(html);
    const hasOpenGraph = hasOgTitle && hasOgDescription && hasOgUrl;

    const hasHreflangPl = /<link[^>]+rel=["']alternate["'][^>]+hreflang=["']pl["'][^>]*>/i.test(
        html
    );
    const hasHreflangEn = /<link[^>]+rel=["']alternate["'][^>]+hreflang=["']en["'][^>]*>/i.test(
        html
    );
    const hasHreflangDe = /<link[^>]+rel=["']alternate["'][^>]+hreflang=["']de["'][^>]*>/i.test(
        html
    );
    const hasHreflangSet = hasHreflangPl && hasHreflangEn && hasHreflangDe;

    const hasCanonical = /<link[^>]+rel=["']canonical["'][^>]*>/i.test(html);

    const errors: string[] = [];
    if (!hasMedicalClinicSchema) errors.push('Missing Schema.org MedicalClinic markup');
    if (!hasOpenGraph) errors.push('Missing OpenGraph tags (og:title/og:description/og:url)');
    if (!hasHreflangSet) errors.push('Missing hreflang annotations for pl/en/de');
    if (!hasCanonical) errors.push('Missing canonical tag');

    return {
        url,
        statusCode,
        hasMedicalClinicSchema,
        hasOpenGraph,
        hasHreflangSet,
        hasCanonical,
        errors,
    };
}

function getAiInsights(input: {
    indexedRate: number;
    ssrPassRate: number;
    avgPosition: number;
    duplicateGroups: number;
    crawlErrors: number;
    totalTracked: number;
}) {
    const findings: string[] = [];
    const recommendations: string[] = [];

    if (input.indexedRate < 70) {
        findings.push('Indexation coverage is below enterprise benchmark (70%).');
        recommendations.push('Prioritize recrawl requests for non-indexed location landing pages.');
    } else {
        findings.push('Indexation coverage is stable and above baseline threshold.');
    }

    if (input.ssrPassRate < 85) {
        findings.push('SSR metadata validation indicates significant rendering gaps.');
        recommendations.push('Fix hreflang/OpenGraph/Schema regressions for failed variants.');
    }

    if (input.avgPosition > 20) {
        findings.push('Average keyword position is outside first-page visibility.');
        recommendations.push(
            'Strengthen local-intent headings and internal links for weak variants.'
        );
    }

    if (input.duplicateGroups > 0) {
        findings.push('Duplicate content clusters detected by seoQuality validation layer.');
        recommendations.push(
            'Consolidate canonical targets and differentiate location content copy.'
        );
    }

    if (input.crawlErrors > 0) {
        findings.push('Crawl issues are present and may reduce index freshness.');
        recommendations.push('Resolve HTTP/crawl status anomalies and re-submit affected URLs.');
    }

    if (!recommendations.length) {
        recommendations.push('Maintain weekly validation runs and monitor ranking deltas daily.');
    }

    let riskLevel: 'low' | 'medium' | 'high' = 'low';
    if (input.ssrPassRate < 70 || input.indexedRate < 50 || input.crawlErrors > 10) {
        riskLevel = 'high';
    } else if (input.ssrPassRate < 85 || input.indexedRate < 70 || input.avgPosition > 20) {
        riskLevel = 'medium';
    }

    return {
        summary: `AI SEO analyst: ${input.totalTracked} location landing pages monitored with ${Math.round(input.indexedRate)}% indexation and ${Math.round(input.ssrPassRate)}% SSR metadata compliance.`,
        findings,
        recommendations,
        riskLevel,
    };
}

async function buildSeoQaPayload(limit: number, includeSsrChecks: boolean, requestId: string) {
    const { rows: locationRows } = await query<ContentLocationRow>(
        `SELECT cl.id, cl.entity_type, cl.entity_id, cl.location_id,
                cl.canonical_url, cl.title_variant, cl.description_variant,
                cl.ai_generated_content, cl.ai_content_status,
                l.slug AS location_slug, l.name AS location_name,
                p.slug AS procedure_slug, p.name AS procedure_name
         FROM content_locations cl
         JOIN locations l ON l.id = cl.location_id
         JOIN procedures p ON p.id = cl.entity_id
         WHERE cl.entity_type = 'procedure'
                     AND cl.is_deleted = 0
                     AND cl.is_published = 1
           AND p.is_active = 1
           AND l.is_active = 1
           AND cl.canonical_url IS NOT NULL
         ORDER BY cl.updated_at DESC
         LIMIT $1`,
        [limit]
    );

    const canonicalPaths = locationRows
        .map((row) => row.canonical_url?.trim() || '')
        .filter((value) => value.length > 0);

    const indexationRows = await queryOptionalRows<IndexationRow>(
        `SELECT url, entity_type, entity_id, location_id, is_indexed,
                crawl_status, http_status, has_issues, issues,
                gsc_impressions, gsc_clicks, gsc_position,
                last_checked_at, last_crawled_at
         FROM indexation_status
         WHERE entity_type = 'procedure'
           AND location_id IS NOT NULL
         ORDER BY updated_at DESC
         LIMIT $1`,
        [Math.max(limit * 3, 100)],
        'indexation_status',
        requestId
    );

    const trafficRows = await queryOptionalRows<TrafficRow>(
        `SELECT path,
                COUNT(DISTINCT session_id) AS sessions,
                COUNT(*) AS views,
                SUM(CASE WHEN is_conversion = 1 THEN 1 ELSE 0 END) AS conversions
         FROM site_visit_events
         WHERE event_at >= NOW() - INTERVAL '24 hours'
           AND path ~ '^/(pl|en|de)/(zabiegi|procedures)/[^/]+/[^/]+'
         GROUP BY path`,
        [],
        'site_visit_events',
        requestId
    );

    const duplicateRows = await queryOptionalRows<DuplicateRow>(
        `SELECT id, canonical_url, duplicate_urls, similarity_score, resolved_at
         FROM duplicate_content_groups
         WHERE resolved_at IS NULL
         ORDER BY detected_at DESC
         LIMIT 200`,
        [],
        'duplicate_content_groups',
        requestId
    );

    const indexMap = new Map<string, IndexationRow>();
    for (const row of indexationRows) {
        indexMap.set(normalizePath(row.url), row);
    }

    const trafficMap = new Map<string, TrafficRow>();
    for (const row of trafficRows) {
        trafficMap.set(normalizePath(row.path), row);
    }

    const duplicatePathSet = new Set<string>();
    for (const row of duplicateRows) {
        duplicatePathSet.add(normalizePath(row.canonical_url));
        if (Array.isArray(row.duplicate_urls)) {
            for (const duplicate of row.duplicate_urls as Array<Record<string, unknown>>) {
                const urlValue = duplicate?.url;
                if (typeof urlValue === 'string') {
                    duplicatePathSet.add(normalizePath(urlValue));
                }
            }
        }
    }

    const ssrChecksByPath = new Map<string, SsrCheckResult[]>();
    if (includeSsrChecks) {
        const locales: Array<'pl' | 'en' | 'de'> = ['pl', 'en', 'de'];

        for (const canonicalPath of canonicalPaths) {
            const normalizedPath = normalizePath(canonicalPath);
            const checks: SsrCheckResult[] = [];

            for (const locale of locales) {
                const url = buildLocalizedUrl(locale, normalizedPath);
                const { statusCode, html } = await fetchHtml(url);
                checks.push(evaluateSsrMetadata(url, statusCode, html));
            }

            ssrChecksByPath.set(normalizedPath, checks);
        }
    }

    const variants = locationRows.map((row) => {
        const canonicalPath = normalizePath(row.canonical_url);
        const index = indexMap.get(canonicalPath) ?? null;
        const traffic = trafficMap.get(canonicalPath) ?? null;
        const ssrChecks = ssrChecksByPath.get(canonicalPath) ?? [];

        const schemaPass = ssrChecks.length
            ? ssrChecks.every((check) => check.hasMedicalClinicSchema)
            : null;
        const ogPass = ssrChecks.length ? ssrChecks.every((check) => check.hasOpenGraph) : null;
        const hreflangPass = ssrChecks.length
            ? ssrChecks.every((check) => check.hasHreflangSet)
            : null;

        const sessions = parseNumber(traffic?.sessions ?? 0);
        const conversions = parseNumber(traffic?.conversions ?? 0);
        const views = parseNumber(traffic?.views ?? 0);
        const engagementRate = sessions > 0 ? Number(((views / sessions) * 100).toFixed(1)) : 0;

        const issues = [
            ...extractIssues(index?.issues ?? null),
            ...ssrChecks.flatMap((check) => check.errors),
        ];

        return {
            entityType: row.entity_type,
            entityId: row.entity_id,
            locationId: row.location_id,
            locationSlug: row.location_slug,
            locationName: row.location_name,
            procedureSlug: row.procedure_slug,
            procedureName: row.procedure_name,
            canonicalUrl: canonicalPath,
            aiContentStatus: row.ai_content_status,
            seoQuality: {
                duplicateRisk: duplicatePathSet.has(canonicalPath),
                contentVariantPresent:
                    Boolean(row.title_variant) ||
                    Boolean(row.description_variant) ||
                    Boolean(row.ai_generated_content),
            },
            metadataValidation: {
                schemaMedicalClinic: schemaPass,
                openGraph: ogPass,
                hreflang: hreflangPass,
                checks: ssrChecks,
            },
            indexation: {
                isIndexed: index?.is_indexed ?? null,
                crawlStatus: index?.crawl_status ?? null,
                httpStatus: index?.http_status ?? null,
                hasIssues: index?.has_issues === 1,
                lastCheckedAt: index?.last_checked_at ?? null,
                lastCrawledAt: index?.last_crawled_at ?? null,
            },
            rankings: {
                averagePosition: parseNumber(index?.gsc_position ?? null),
                impressions: parseNumber(index?.gsc_impressions ?? null),
                clicks: parseNumber(index?.gsc_clicks ?? null),
                ctr:
                    parseNumber(index?.gsc_impressions ?? null) > 0
                        ? Number(
                              (
                                  (parseNumber(index?.gsc_clicks ?? null) /
                                      parseNumber(index?.gsc_impressions ?? null)) *
                                  100
                              ).toFixed(2)
                          )
                        : 0,
            },
            performance: {
                sessions24h: sessions,
                views24h: views,
                conversions24h: conversions,
                engagementRate,
            },
            issues,
        };
    });

    const indexedPages = variants.filter((item) => item.indexation.isIndexed === 1).length;
    const unknownOrUnindexedPages = variants.filter(
        (item) => item.indexation.isIndexed !== 1
    ).length;
    const crawlErrors = variants.filter(
        (item) =>
            item.indexation.crawlStatus === 'error' ||
            (item.indexation.httpStatus !== null && item.indexation.httpStatus >= 400)
    ).length;
    const ssrChecked = variants.filter(
        (item) => item.metadataValidation.schemaMedicalClinic !== null
    );
    const ssrPassCount = ssrChecked.filter(
        (item) =>
            item.metadataValidation.schemaMedicalClinic &&
            item.metadataValidation.openGraph &&
            item.metadataValidation.hreflang
    ).length;
    const ssrPassRate = ssrChecked.length > 0 ? (ssrPassCount / ssrChecked.length) * 100 : 0;

    const rankingPool = variants
        .map((item) => item.rankings.averagePosition)
        .filter((value) => value > 0);
    const avgPosition =
        rankingPool.length > 0
            ? rankingPool.reduce((sum, value) => sum + value, 0) / rankingPool.length
            : 0;

    const impressionsTotal = variants.reduce((sum, item) => sum + item.rankings.impressions, 0);
    const clicksTotal = variants.reduce((sum, item) => sum + item.rankings.clicks, 0);
    const ctrTotal = impressionsTotal > 0 ? (clicksTotal / impressionsTotal) * 100 : 0;

    const schemaCoverage =
        ssrChecked.length > 0
            ? (ssrChecked.filter((item) => item.metadataValidation.schemaMedicalClinic).length /
                  ssrChecked.length) *
              100
            : 0;
    const openGraphCoverage =
        ssrChecked.length > 0
            ? (ssrChecked.filter((item) => item.metadataValidation.openGraph).length /
                  ssrChecked.length) *
              100
            : 0;
    const hreflangCoverage =
        ssrChecked.length > 0
            ? (ssrChecked.filter((item) => item.metadataValidation.hreflang).length /
                  ssrChecked.length) *
              100
            : 0;

    const crawlStatusBreakdown = variants.reduce<Record<string, number>>((acc, item) => {
        const key = item.indexation.crawlStatus || 'unknown';
        acc[key] = (acc[key] ?? 0) + 1;
        return acc;
    }, {});

    const topPagesByTraffic = [...variants]
        .sort((a, b) => b.performance.sessions24h - a.performance.sessions24h)
        .slice(0, 10)
        .map((item) => ({
            canonicalUrl: item.canonicalUrl,
            procedureName: item.procedureName,
            locationName: item.locationName,
            sessions24h: item.performance.sessions24h,
            conversions24h: item.performance.conversions24h,
        }));

    const rankingWatchlist = [...variants]
        .filter((item) => item.rankings.averagePosition > 0)
        .sort((a, b) => a.rankings.averagePosition - b.rankings.averagePosition)
        .slice(0, 20)
        .map((item) => ({
            canonicalUrl: item.canonicalUrl,
            keywordHint: `${item.procedureName} ${item.locationName}`,
            averagePosition: item.rankings.averagePosition,
            impressions: item.rankings.impressions,
            clicks: item.rankings.clicks,
            ctr: item.rankings.ctr,
        }));

    const aiInsights = getAiInsights({
        indexedRate: variants.length > 0 ? (indexedPages / variants.length) * 100 : 0,
        ssrPassRate,
        avgPosition,
        duplicateGroups: duplicateRows.length,
        crawlErrors,
        totalTracked: variants.length,
    });

    return {
        generatedAt: new Date().toISOString(),
        totals: {
            trackedPages: variants.length,
            indexedPages,
            pendingIndexation: unknownOrUnindexedPages,
            crawlErrors,
            duplicateGroups: duplicateRows.length,
            averagePosition: Number(avgPosition.toFixed(2)),
            avgCtr: Number(ctrTotal.toFixed(2)),
            schemaCoverage: Number(schemaCoverage.toFixed(1)),
            openGraphCoverage: Number(openGraphCoverage.toFixed(1)),
            hreflangCoverage: Number(hreflangCoverage.toFixed(1)),
            ssrPassRate: Number(ssrPassRate.toFixed(1)),
        },
        monitors: {
            crawlStatus: crawlStatusBreakdown,
            topPagesByTraffic,
            rankingWatchlist,
        },
        aiInsights,
        variants,
    };
}

export async function GET(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();

    try {
        const token = getAuthToken(request);
        const secret = getJwtSecret();

        if (!token || !secret) {
            return error('Unauthorized', 401);
        }

        jwt.verify(token, secret) as JwtPayload;

        const limit = parseLimit(request);
        const includeSsrChecks = parseBooleanFlag(request, 'includeSsr');

        const payload = await buildSeoQaPayload(limit, includeSsrChecks, requestId);

        return Response.json(
            {
                success: true,
                data: payload,
            },
            {
                headers: {
                    'x-request-id': requestId,
                    'Cache-Control': 'no-store',
                },
            }
        );
    } catch (requestError) {
        log.error('SEO QA dashboard GET failed', {
            requestId,
            error: requestError instanceof Error ? requestError.message : 'Unknown error',
        });
        return error('Failed to load SEO QA dashboard', 500);
    }
}

export async function POST(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();

    try {
        const token = getAuthToken(request);
        const secret = getJwtSecret();

        if (!token || !secret) {
            return error('Unauthorized', 401);
        }

        jwt.verify(token, secret) as JwtPayload;

        const limit = parseLimit(request);
        const includeSsrChecks = parseBooleanFlag(request, 'includeSsr');

        const { rows } = await query<{ canonical_url: string | null }>(
            `SELECT canonical_url
             FROM content_locations
             WHERE entity_type = 'procedure'
                             AND is_deleted = 0
                             AND is_published = 1
               AND canonical_url IS NOT NULL
             ORDER BY updated_at DESC
             LIMIT $1`,
            [Math.max(limit, 50)]
        );

        const urls = rows
            .map((row) => normalizePath(row.canonical_url))
            .filter((value) => value.length > 0);

        const refreshTasks = await Promise.allSettled([
            detectDuplicateContent('procedure', 85),
            updateIndexationStatus(urls, 'api-refresh'),
        ]);

        const failedTask = refreshTasks.find((task) => task.status === 'rejected');
        if (failedTask) {
            const reason =
                failedTask.status === 'rejected'
                    ? failedTask.reason instanceof Error
                        ? failedTask.reason.message
                        : 'Unknown error'
                    : null;

            log.warn(
                'SEO QA refresh auxiliary task failed but dashboard payload will still return',
                {
                    requestId,
                    reason,
                }
            );
        }

        const payload = await buildSeoQaPayload(limit, includeSsrChecks, requestId);

        return Response.json(
            {
                success: true,
                data: payload,
                message: 'SEO QA refresh completed',
            },
            {
                headers: {
                    'x-request-id': requestId,
                    'Cache-Control': 'no-store',
                },
            }
        );
    } catch (requestError) {
        log.error('SEO QA dashboard refresh failed', {
            requestId,
            error: requestError instanceof Error ? requestError.message : 'Unknown error',
        });
        return error('Failed to refresh SEO QA dashboard', 500);
    }
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
