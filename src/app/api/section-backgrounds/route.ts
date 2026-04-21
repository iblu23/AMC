import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { applySemiStaticContentCaching } from '@/lib/cache/cachingStrategyAdapter';
import { PRICE_LIST_CACHE_CONFIG } from '@/server/services/priceListOrchestratorService';
import { recordCacheOutcome } from '@/server/observability/priceListObservability';
export const runtime = 'nodejs';

/**
 * Performance Orchestrator — TIER 2b (Semi-Static Content)
 *
 * Section backgrounds list endpoint. GET success responses carry the
 * semi-static tier cache policy; admin mutations on the companion
 * `[pageKey]` route invalidate via `invalidateProceduresContent()`.
 */
export const dynamic = 'force-dynamic';

async function GETHandler() {
    const startedAt = Date.now();

    try {
        const { rows } = await query('SELECT * FROM section_backgrounds ORDER BY page_key ASC');
        const response = success(rows);

        applySemiStaticContentCaching(response, {
            revalidateSeconds: PRICE_LIST_CACHE_CONFIG.SECTION_BACKGROUNDS.revalidateSeconds,
            tag: PRICE_LIST_CACHE_CONFIG.SECTION_BACKGROUNDS.tag,
        });

        recordCacheOutcome({
            tier: 'section-backgrounds',
            outcome: 'miss',
            durationMs: Date.now() - startedAt,
        });

        return response;
    } catch (e) {
        log.error('Error fetching section backgrounds', {
            route: '/api/section-backgrounds',
            error: e,
        });
        recordCacheOutcome({
            tier: 'section-backgrounds',
            outcome: 'error',
            durationMs: Date.now() - startedAt,
        });
        return error('Failed to fetch section backgrounds', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/section-backgrounds' });

export const POST = methodNotAllowed('POST');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
