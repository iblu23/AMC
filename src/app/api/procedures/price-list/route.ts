import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import * as Sentry from '@sentry/nextjs';
import { trace } from '@opentelemetry/api';
import { listProcedurePriceList } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { cacheFetch, buildCacheKey, CACHE_PREFIX } from '@/lib/cache';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { applyRealTimeContentCaching } from '@/lib/cache/cachingStrategyAdapter';
import {
    deletePriceListInFlightRequest,
    getPriceListInFlightRequest,
    hasPriceListInFlightRequest,
    setPriceListInFlightRequest,
} from '@/lib/cache/priceListRequestCoalescing';
import { PRICE_LIST_CACHE_CONFIG } from '@/server/services/priceListOrchestratorService';
import { recordCacheOutcome } from '@/server/observability/priceListObservability';

export const runtime = 'nodejs';

/**
 * Performance Orchestrator — TIER 3 (Real-Time Content)
 *
 * Price list payloads are highly volatile (admin edits, currency drift,
 * doctor overrides). HTTP caching is disabled end-to-end via the real-time
 * adapter; server-side request coalescing still prevents thundering herd
 * within a 60s window. Invalidation is driven by the orchestrator's
 * `invalidateAllPriceListCaches()` helper on mutations.
 */
export const dynamic = 'force-dynamic';

/**
 * REQUEST COALESCING: In-flight request deduplication
 * Prevents duplicate fetches when multiple clients request the same data simultaneously
 */
const tracer = trace.getTracer('amc.price-list.route');

function resolveStaffIdParam(params: URLSearchParams): string | undefined {
    return params.get('staffId') ?? params.get('doctorId') ?? undefined;
}

function resolveSearchParam(params: URLSearchParams): string | undefined {
    return params.get('q') ?? params.get('search') ?? undefined;
}

function buildPriceListCacheKey(params: URLSearchParams): string {
    return buildCacheKey(CACHE_PREFIX.PROCEDURES, {
        price_list: '1',
        lang: params.get('lang') ?? undefined,
        staffId: resolveStaffIdParam(params),
        search: resolveSearchParam(params),
        currency: params.get('currency') ?? undefined,
    });
}

/**
 * Calculate ETag from response body
 * Used for cache validation and client-side etag matching
 */
function calculateETag(body: string): string {
    return `"${createHash('sha256').update(body).digest('hex').substring(0, 16)}"`;
}

async function GETHandler(request: NextRequest) {
    const handlerStartedAt = Date.now();
    const requestId = request.headers.get('x-request-id') ?? undefined;
    const url = new URL(request.url);
    const cacheKey = buildPriceListCacheKey(url.searchParams);
    const routeSpanName = `api.procedures.price-list.${url.searchParams.toString() ? 'with-query' : 'plain'}`;
    const locale = url.searchParams.get('lang') ?? 'pl';

    return await Sentry.startSpan(
        {
            name: routeSpanName,
            op: 'http.server',
            attributes: {
                'amc.route': '/api/procedures/price-list',
                'amc.cache.key': cacheKey,
                'amc.query.lang': url.searchParams.get('lang') ?? 'default',
                'amc.query.currency': url.searchParams.get('currency') ?? 'PLN',
            },
        },
        async () =>
            tracer.startActiveSpan(routeSpanName, async (span) => {
                try {
                    span.setAttribute('amc.route', '/api/procedures/price-list');
                    span.setAttribute('amc.cache.key', cacheKey);
                    span.setAttribute('amc.query.lang', url.searchParams.get('lang') ?? 'default');
                    span.setAttribute(
                        'amc.query.currency',
                        url.searchParams.get('currency') ?? 'PLN'
                    );

                    /**
                     * PHASE 1: Request coalescing
                     * If identical request is in-flight, return the existing Promise
                     * Prevents thundering herd during concurrent identical requests
                     */
                    if (hasPriceListInFlightRequest(cacheKey)) {
                        span.setAttribute('amc.cache.coalesced', true);
                        const cachedData = await getPriceListInFlightRequest(cacheKey)!;
                        const response = new NextResponse(cachedData.body, {
                            status: cachedData.status,
                        });
                        response.headers.set('content-type', 'application/json; charset=utf-8');
                        response.headers.set('etag', cachedData.etag);
                        response.headers.set('x-cache', 'COALESCED');
                        applyRealTimeContentCaching(response, {
                            tag: PRICE_LIST_CACHE_CONFIG.PRICE_LIST.tag,
                        });
                        recordCacheOutcome({
                            tier: 'price-list',
                            // Coalesced responses rode on top of another in-
                            // flight fetch; the effective origin pressure was
                            // zero → count them as `hit` to make the ratio
                            // meaningful for coalescing dashboards.
                            outcome: 'hit',
                            durationMs: Date.now() - handlerStartedAt,
                            xCache: 'COALESCED',
                            locale,
                            requestId,
                        });
                        return response;
                    }

                    /**
                     * PHASE 2: Server-side cache + fetch
                     * Cache TTL: 60s (short for admin mutations to appear quickly)
                     * Invalidation happens via invalidateProceduresContent() on price writes
                     */
                    const PRICE_LIST_TTL_SECONDS = 60;

                    const fetchPromise = (async () => {
                        try {
                            const cachedData = await cacheFetch<{
                                body: string;
                                status: number;
                                contentType: string;
                            }>(
                                cacheKey,
                                async () => {
                                    const response = await listProcedurePriceList(request);
                                    const body = await response.text();

                                    return {
                                        body,
                                        status: response.status,
                                        contentType:
                                            response.headers.get('content-type') ??
                                            'application/json; charset=utf-8',
                                    };
                                },
                                { ttlSeconds: PRICE_LIST_TTL_SECONDS }
                            );

                            const etag = calculateETag(cachedData.body);

                            return {
                                body: cachedData.body,
                                status: cachedData.status,
                                etag,
                            };
                        } finally {
                            // Always cleanup so failed requests cannot pin stale coalesced promises.
                            deletePriceListInFlightRequest(cacheKey);
                        }
                    })();

                    // Register in-flight request for coalescing
                    setPriceListInFlightRequest(cacheKey, fetchPromise);

                    const cachedData = await fetchPromise;
                    span.setAttribute('http.status_code', cachedData.status);
                    span.setAttribute('amc.response.bytes', cachedData.body.length);
                    span.setAttribute('amc.cache.coalesced', false);

                    const response = new NextResponse(cachedData.body, {
                        status: cachedData.status,
                    });
                    response.headers.set('content-type', 'application/json; charset=utf-8');
                    response.headers.set('etag', cachedData.etag);

                    /**
                     * PHASE 3: HTTP Cache-Control strategy (TIER 3 — Real-Time)
                     * Applied via the Performance Orchestrator caching adapter so
                     * headers stay consistent with the documented tier contract:
                     *   Cache-Control:     no-store, no-cache, must-revalidate
                     *   CDN-Cache-Control: no-store
                     *   Pragma:            no-cache
                     *   Vary:              Accept-Language, Accept-Encoding
                     */
                    applyRealTimeContentCaching(response, {
                        tag: PRICE_LIST_CACHE_CONFIG.PRICE_LIST.tag,
                    });
                    response.headers.set('x-cache', 'FRESH');

                    recordCacheOutcome({
                        tier: 'price-list',
                        // FRESH path did the real work — this is a `miss`
                        // from the perspective of the origin-pressure
                        // dashboard. Coalesced siblings are separately
                        // tagged `hit` above.
                        outcome: cachedData.status >= 500 ? 'error' : 'miss',
                        durationMs: Date.now() - handlerStartedAt,
                        xCache: 'FRESH',
                        locale,
                        requestId,
                    });
                    return response;
                } finally {
                    span.end();
                }
            })
    );
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedures/price-list' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
