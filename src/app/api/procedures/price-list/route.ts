import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import * as Sentry from '@sentry/nextjs';
import { trace } from '@opentelemetry/api';
import { listProcedurePriceList } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { cacheFetch, buildCacheKey, CACHE_PREFIX } from '@/lib/cache';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

/**
 * REQUEST COALESCING: In-flight request deduplication
 * Prevents duplicate fetches when multiple clients request the same data simultaneously
 */
const inFlightRequests = new Map<string, Promise<{ body: string; status: number; etag: string }>>();
const tracer = trace.getTracer('amc.price-list.route');

function resolveStaffIdParam(params: URLSearchParams): string | undefined {
    return params.get('staffId') ?? params.get('doctorId') ?? undefined;
}

function buildPriceListCacheKey(params: URLSearchParams): string {
    return buildCacheKey(CACHE_PREFIX.PROCEDURES, {
        price_list: '1',
        lang: params.get('lang') ?? undefined,
        staffId: resolveStaffIdParam(params),
        search: params.get('search') ?? undefined,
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
    const url = new URL(request.url);
    const cacheKey = buildPriceListCacheKey(url.searchParams);
    const routeSpanName = `api.procedures.price-list.${url.searchParams.toString() ? 'with-query' : 'plain'}`;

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
                    if (inFlightRequests.has(cacheKey)) {
                        span.setAttribute('amc.cache.coalesced', true);
                        const cachedData = await inFlightRequests.get(cacheKey)!;
                        const response = new NextResponse(cachedData.body, {
                            status: cachedData.status,
                        });
                        response.headers.set('content-type', 'application/json; charset=utf-8');
                        response.headers.set('etag', cachedData.etag);
                        response.headers.set('x-cache', 'COALESCED');
                        // Keep this endpoint fresh so newly added procedures show immediately.
                        response.headers.set('cache-control', 'no-store, no-cache, must-revalidate');
                        return response;
                    }

                /**
                 * PHASE 2: Server-side cache + fetch
                 * Cache TTL: 60s (short for admin mutations to appear quickly)
                 * Invalidation happens via invalidateProceduresContent() on price writes
                 */
                    const PRICE_LIST_TTL_SECONDS = 60;

                    const fetchPromise = (async () => {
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

                    // Remove the request from in-flight map after completion
                    inFlightRequests.delete(cacheKey);

                    return {
                        body: cachedData.body,
                        status: cachedData.status,
                        etag,
                    };
                    })();

                // Register in-flight request for coalescing
                    inFlightRequests.set(cacheKey, fetchPromise);

                    const cachedData = await fetchPromise;
                    span.setAttribute('http.status_code', cachedData.status);
                    span.setAttribute('amc.response.bytes', cachedData.body.length);
                    span.setAttribute('amc.cache.coalesced', false);

                    const response = new NextResponse(cachedData.body, { status: cachedData.status });
                    response.headers.set('content-type', 'application/json; charset=utf-8');
                    response.headers.set('etag', cachedData.etag);

                /**
                 * PHASE 3: HTTP Cache-Control strategy
                 * No-store/no-cache ensures admin updates become visible without delay.
                 * Vary keeps locale/encoding-specific responses separated.
                 */
                    response.headers.set('cache-control', 'no-store, no-cache, must-revalidate');
                    response.headers.set('vary', 'Accept-Language, Accept-Encoding');
                    response.headers.set('x-cache', 'FRESH');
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
