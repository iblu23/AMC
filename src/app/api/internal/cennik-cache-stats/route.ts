/**
 * GET /api/internal/cennik-cache-stats
 *
 * Read-only snapshot of the in-process Performance Orchestrator counters:
 *   - Per-tier invocation / ok / degraded / timeout / error counts
 *   - Per-tier cache outcome tallies (hit | miss | stale | bypass | error)
 *   - Per-tier mean and max duration (ms)
 *   - Orchestration aggregate (fullySuccessfulRatio, meanDurationMs, maxDurationMs)
 *
 * Use cases:
 *   - Synthetic monitoring probes (cron / uptime checks)
 *   - Ops dashboards (scrape on a 30s cadence)
 *   - Phase 6 canary gates (decide rollout based on live ratios)
 *
 * Security:
 *   - In production the endpoint requires `x-internal-token` matching
 *     `process.env.INTERNAL_METRICS_TOKEN`. In dev/test the token is
 *     optional so engineers can curl it locally.
 *   - Response headers are `no-store` to prevent CDN caching of what
 *     is intentionally a point-in-time view.
 */

import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { getCennikCacheStatsSnapshot } from '@/server/observability/priceListObservability';
import { applyRealTimeContentCaching } from '@/lib/cache/cachingStrategyAdapter';
import { getCennikRolloutConfigSnapshot } from '@/server/rollout/cennikOrchestratorRollout';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isAuthorized(request: NextRequest): boolean {
    const env = process.env.NODE_ENV;
    const expected = process.env.INTERNAL_METRICS_TOKEN;

    if (env !== 'production') {
        return true;
    }

    if (!expected) {
        // Fail closed in production when the token is not configured.
        return false;
    }

    const provided = request.headers.get('x-internal-token');
    return provided === expected;
}

async function GETHandler(request: NextRequest): Promise<Response> {
    if (!isAuthorized(request)) {
        const response = NextResponse.json(
            { success: false, error: 'unauthorized' },
            { status: 401 }
        );
        applyRealTimeContentCaching(response, { tag: 'cennik:internal-stats' });
        return response;
    }

    const snapshot = getCennikCacheStatsSnapshot();
    const rolloutConfig = getCennikRolloutConfigSnapshot();

    const response = NextResponse.json(
        {
            success: true,
            data: {
                ...snapshot,
                rolloutConfig,
            },
        },
        { status: 200 }
    );

    applyRealTimeContentCaching(response, { tag: 'cennik:internal-stats' });

    return response;
}

export const GET = withErrorHandling(GETHandler, {
    route: '/api/internal/cennik-cache-stats',
});
