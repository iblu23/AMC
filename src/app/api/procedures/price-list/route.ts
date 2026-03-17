import { NextRequest, NextResponse } from 'next/server';
import { listProcedurePriceList } from '@/server/controllers/procedures';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { applyCacheControl, CACHE_CONTROL } from '@/lib/cache/policies';
import { cacheFetch, buildCacheKey, CACHE_PREFIX, CACHE_TTL } from '@/lib/cache';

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
        currency: params.get('currency') ?? undefined,
    });
}

export async function GET(request: NextRequest) {
    const url = new URL(request.url);
    const cacheKey = buildPriceListCacheKey(url.searchParams);

    // Use server-side caching with 5-minute TTL (same as PROCEDURES_LIST)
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
        { ttlSeconds: CACHE_TTL.PROCEDURES_LIST }
    );

    const response = new NextResponse(cachedData.body, { status: cachedData.status });
    response.headers.set('content-type', cachedData.contentType);

    // Use longer cache duration now that we have server-side caching
    // Vary by Accept-Language for internationalization
    applyCacheControl(response.headers, CACHE_CONTROL.SEMI_DYNAMIC_SWR, 'Accept-Language');
    return response;
}

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
