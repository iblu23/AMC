import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import {
    refreshExchangeRatesFromExternal,
    readExchangeRatesSnapshot,
} from '@/server/services/exchangeRatesService';
import { invalidateFxContent } from '@/lib/cache/invalidation';
import { log } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/**
 * GET /api/cron/exchange-rates — Sole authoritative refresh entrypoint.
 * Triggered every 4 hours by Vercel Cron. Automatically monitored by Sentry Crons
 * via `automaticVercelMonitors: true` in next.config.ts.
 *
 * Public request paths MUST NOT trigger this logic. This route is the only
 * caller that may invoke refreshExchangeRatesFromExternal.
 */
async function handler(request: NextRequest): Promise<Response> {
    const cronSecret = process.env.CRON_SECRET?.trim();
    if (!cronSecret) {
        log.error('security_event:missing_cron_secret_exchange_rates', {
            route: '/api/cron/exchange-rates',
            method: request.method,
        });
        return NextResponse.json({ error: 'Service unavailable' }, { status: 503 });
    }

    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const startedAt = Date.now();
    log.info('exchange_rates:cron_invoked', { route: '/api/cron/exchange-rates' });

    let refreshError: string | null = null;

    try {
        await refreshExchangeRatesFromExternal({ bypassCooldown: true });
    } catch (error) {
        refreshError = error instanceof Error ? error.message : String(error);
        log.error('exchange_rates:cron_refresh_failed', {
            error: refreshError,
            elapsedMs: Date.now() - startedAt,
        });
    }

    const snapshot = readExchangeRatesSnapshot();
    const elapsedMs = Date.now() - startedAt;

    // Propagate new FX revision to SSE clients and invalidate price-list L1 cache.
    if (refreshError === null) {
        invalidateFxContent(snapshot.revision);
    }

    log.info('exchange_rates:cron_completed', {
        success: refreshError === null,
        revision: snapshot.revision,
        effectiveDate: snapshot.effectiveDate,
        source: snapshot.source,
        stale: snapshot.stale,
        rateCount: Object.keys(snapshot.rates).filter((k) => snapshot.rates[k] !== null).length,
        elapsedMs,
    });

    return NextResponse.json({
        success: refreshError === null,
        data: {
            revision: snapshot.revision,
            effectiveDate: snapshot.effectiveDate,
            source: snapshot.source,
            stale: snapshot.stale,
            fetchedAt: snapshot.fetchedAt,
            rateCount: Object.keys(snapshot.rates).filter((k) => snapshot.rates[k] !== null).length,
            elapsedMs,
        },
        ...(refreshError ? { error: refreshError } : {}),
    });
}

export const GET = withErrorHandling(handler, { route: '/api/cron/exchange-rates' });
