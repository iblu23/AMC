import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { log } from '@/lib/logger';
import {
    ensureFxSnapshotHydrated,
    readExchangeRatesSnapshot,
    updateExchangeRatesManually,
} from '@/server/services/exchangeRatesService';
import { exchangeRatesUpdateSchema } from '@/server/validators/exchangeRates';
import { computeETag, isMatchingETag } from '@/lib/fxRevision';
import { CACHE_CONTROL } from '@/lib/cache/policies';
import { invalidateFxContent } from '@/lib/cache/invalidation';

function handleError(error: unknown, fallbackMessage: string): NextResponse {
    if (error instanceof ZodError) {
        return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
    }

    return NextResponse.json({ success: false, error: fallbackMessage }, { status: 500 });
}

export async function getExchangeRates(request: NextRequest) {
    try {
        const refresh = request.nextUrl.searchParams.get('refresh') === 'true';
        if (refresh) {
            log.warn('security_event:public_exchange_rates_refresh_attempt', {
                route: '/api/exchange-rates',
                method: request.method,
                requestId: request.headers.get('x-request-id') ?? 'unknown',
                ipCountry: request.headers.get('x-vercel-ip-country') ?? 'unknown',
            });

            return NextResponse.json(
                {
                    success: false,
                    error: 'Public exchange-rate refresh is disabled. Use the admin refresh route.',
                },
                { status: 400 }
            );
        }

        await ensureFxSnapshotHydrated();
        const data = readExchangeRatesSnapshot();
        const etag = computeETag(data.revision);

        // Conditional GET: return 304 Not Modified if client already has this revision.
        const ifNoneMatch = request.headers.get('if-none-match');
        if (ifNoneMatch && isMatchingETag(ifNoneMatch, data.revision)) {
            return new NextResponse(null, {
                status: 304,
                headers: {
                    ETag: etag,
                    'Cache-Control': CACHE_CONTROL.PUBLIC_SWR_FX,
                    Vary: 'Accept-Encoding',
                },
            });
        }

        const response = NextResponse.json({
            success: true,
            data: {
                ...data,
                _meta: {
                    stale: data.stale,
                    revision: data.revision,
                    effectiveDate: data.effectiveDate,
                },
            },
        });

        response.headers.set('ETag', etag);
        response.headers.set('Vary', 'Accept-Encoding');

        return response;
    } catch (error) {
        return handleError(error, 'Failed to fetch exchange rates');
    }
}

export async function updateExchangeRates(
    request: NextRequest,
    actor?: {
        id?: number;
    }
) {
    try {
        const payload = exchangeRatesUpdateSchema.parse(await request.json());

        const data = await updateExchangeRatesManually({
            eur: payload.eur,
            usd: payload.usd,
            source: payload.source,
            updatedBy: actor?.id ?? null,
        });

        // Propagate new revision to SSE clients and bust price-list caches.
        invalidateFxContent(data.revision);

        return NextResponse.json({ success: true, data });
    } catch (error) {
        return handleError(error, 'Failed to update exchange rates');
    }
}
