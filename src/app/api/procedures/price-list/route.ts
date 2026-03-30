import { NextRequest, NextResponse } from 'next/server';
import { listProcedurePriceList } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { applyCacheControl, CACHE_CONTROL } from '@/lib/cache/policies';
import { cacheFetch, buildCacheKey, CACHE_PREFIX } from '@/lib/cache';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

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

async function GETHandler(request: NextRequest) {
    const url = new URL(request.url);
    const cacheKey = buildPriceListCacheKey(url.searchParams);

    // Short server-side cache (60 s) so admin mutations reflect quickly.
    // invalidateProceduresContent() clears this on every price write.
    const PRICE_LIST_TTL_SECONDS = 60;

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

    const response = new NextResponse(cachedData.body, { status: cachedData.status });
    response.headers.set('content-type', cachedData.contentType);

    // Use short-lived private cache so price changes appear quickly on the
    // frontend — consistent with how staff and news endpoints behave.
    applyCacheControl(response.headers, CACHE_CONTROL.PRIVATE_SHORT_LIVED, 'Accept-Language');
    return response;
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedures/price-list' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
