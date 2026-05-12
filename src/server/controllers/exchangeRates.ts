import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { log } from '@/lib/logger';
import {
    ensureFxSnapshotHydrated,
    readExchangeRatesSnapshot,
    updateExchangeRatesManually,
} from '@/server/services/exchangeRatesService';
import { exchangeRatesUpdateSchema } from '@/server/validators/exchangeRates';
import { computeETag } from '@/lib/fxRevision';
import { invalidateFxContent } from '@/lib/cache/invalidation';
import {
    applyCacheObservability,
    handleConditionalGet,
    FX_CACHE_CONFIG,
    startTrackedRequest,
    finalizeTrackedRequest,
} from '@/lib/cache/observability';
import { recordSnapshotPublished } from '@/server/services/fxMetricsService';
import { ensureColdStartHydration } from '@/server/services/fxWarmupService';

function handleError(error: unknown, fallbackMessage: string): NextResponse {
    if (error instanceof ZodError) {
        return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
    }

    return NextResponse.json({ success: false, error: fallbackMessage }, { status: 500 });
}

export async function getExchangeRates(request: NextRequest) {
    const requestId = crypto.randomUUID();

    try {
        startTrackedRequest(requestId, request);

        const refresh = request.nextUrl.searchParams.get('refresh') === 'true';
        if (refresh) {
            log.warn('security_event:public_exchange_rates_refresh_attempt', {
                route: '/api/exchange-rates',
                method: request.method,
                requestId,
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

        // Hydrate once on cold start; skip entirely on warm paths (lock-free synchronous check).
        if (readExchangeRatesSnapshot().revision === 'unavailable') {
            await ensureColdStartHydration();
            await ensureFxSnapshotHydrated();
        }

        const data = readExchangeRatesSnapshot();
        const etag = computeETag(data.revision);

        // Phase 6: Handle conditional GET with proper 304 response
        const conditional = handleConditionalGet(request, etag);
        if (conditional.notModifiedResponse) {
            log.debug('fx_controller:conditional_get_304', {
                requestId,
                revision: data.revision,
            });
            return finalizeTrackedRequest(requestId, conditional.notModifiedResponse);
        }

        // Build response with Phase 6 cache observability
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

        // Apply CDN-friendly cache headers and metrics tracking
        const enhancedResponse = applyCacheObservability(response, {
            etag,
            config: FX_CACHE_CONFIG,
            requestId,
            servedFromCache: false, // This is computed fresh
            isStale: data.stale,
        });

        return finalizeTrackedRequest(requestId, enhancedResponse);
    } catch (error) {
        log.error('fx_controller:get_failed', {
            requestId,
            error: error instanceof Error ? error.message : String(error),
        });
        return handleError(error, 'Failed to fetch exchange rates');
    }
}

export async function updateExchangeRates(
    request: NextRequest,
    actor?: {
        id?: number;
    }
) {
    const requestId = crypto.randomUUID();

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

        // Phase 6: Record snapshot publication metrics
        recordSnapshotPublished(
            data.revision,
            data.fetchedAt ?? new Date().toISOString(),
            0, // Build duration not applicable for manual updates
            0, // Generation managed by service
            data.stale
        );

        log.info('fx_controller:manual_update_completed', {
            requestId,
            revision: data.revision,
            updatedBy: actor?.id ?? 'system',
        });

        return NextResponse.json({ success: true, data });
    } catch (error) {
        log.error('fx_controller:update_failed', {
            requestId,
            error: error instanceof Error ? error.message : String(error),
        });
        return handleError(error, 'Failed to update exchange rates');
    }
}
