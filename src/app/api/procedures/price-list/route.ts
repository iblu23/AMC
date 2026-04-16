import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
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

    /**
     * PHASE 1: Request coalescing
     * If identical request is in-flight, return the existing Promise
     * Prevents thundering herd during concurrent identical requests
     */
    if (inFlightRequests.has(cacheKey)) {
        const cachedData = await inFlightRequests.get(cacheKey)!;
        const response = new NextResponse(cachedData.body, { status: cachedData.status });
        response.headers.set('content-type', 'application/json; charset=utf-8');
        response.headers.set('etag', cachedData.etag);
        response.headers.set('x-cache', 'COALESCED');
        // Aggressive CDN + client cache for coalesced responses
        response.headers.set(
            'cache-control',
            'public, max-age=3600, stale-while-revalidate=86400, stale-if-error=604800'
        );
        return response;
    }

    /**
     * PHASE 2: Server-side cache + fetch
     * Cache TTL: 60s (short for admin mutations to appear quickly)
     * Invalidation happens via invalidateProceduresContent() on price writes
     */
    const PRICE_LIST_TTL_SECONDS = 60;

    const fetchPromise = (async () => {
        const cachedData = await cacheFetch<{ body: string; status: number; contentType: string }>(
            cacheKey,
            async () => {
                const response = await listProcedurePriceList(request);
                const body = await response.text();

                return {
                    body,
                    status: response.status,
                    contentType:
                        response.headers.get('content-type') ?? 'application/json; charset=utf-8',
                };
            },
            { ttlSeconds: PRICE_LIST_TTL_SECONDS }
        );

        const etag = calculateETag(cachedData.body);

        // Remote the request from in-flight map after completion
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

    const response = new NextResponse(cachedData.body, { status: cachedData.status });
    response.headers.set('content-type', 'application/json; charset=utf-8');
    response.headers.set('etag', cachedData.etag);

    /**
     * PHASE 3: HTTP Cache-Control strategy
     * Cache-Control: public (CDN + browser) → max-age=3600 (1h fresh)
     *              → stale-while-revalidate=86400 (serve stale up to 1d while revalidating)
     *              → stale-if-error=604800 (serve stale up to 7d if origin unreachable)
     * Vary: Accept-Language (separate cache per locale)
     */
    response.headers.set(
        'cache-control',
        'public, max-age=3600, stale-while-revalidate=86400, stale-if-error=604800'
    );
    response.headers.set('vary', 'Accept-Language, Accept-Encoding');
    response.headers.set('x-cache', 'FRESH');

    return response;
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedures/price-list' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
