import { NextRequest } from 'next/server';
import { listPricingDoctors } from '@/server/controllers/procedureDoctorPrices';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { applySemiStaticContentCaching } from '@/lib/cache/cachingStrategyAdapter';
import { PRICE_LIST_CACHE_CONFIG } from '@/server/services/priceListOrchestratorService';
import { recordCacheOutcome } from '@/server/observability/priceListObservability';

export const runtime = 'nodejs';

/**
 * Performance Orchestrator — TIER 2a (Semi-Static Content)
 *
 * Doctors change periodically when assignments/overrides are added in the
 * admin. We stay `force-dynamic` (no ISR at the framework level) and rely
 * on CDN + browser caching via `Cache-Control`. Admin mutations invalidate
 * the tag through `invalidateProceduresContent()`.
 */
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const startedAt = Date.now();
    const requestId = request.headers.get('x-request-id') ?? undefined;
    const response = await listPricingDoctors();

    if (response.ok) {
        applySemiStaticContentCaching(response, {
            revalidateSeconds: PRICE_LIST_CACHE_CONFIG.PRICING_DOCTORS.revalidateSeconds,
            tag: PRICE_LIST_CACHE_CONFIG.PRICING_DOCTORS.tag,
        });
        recordCacheOutcome({
            tier: 'pricing-doctors',
            outcome: 'miss',
            durationMs: Date.now() - startedAt,
            requestId,
        });
    } else {
        recordCacheOutcome({
            tier: 'pricing-doctors',
            outcome: 'error',
            durationMs: Date.now() - startedAt,
            requestId,
        });
    }

    return response;
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedures/doctors' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
