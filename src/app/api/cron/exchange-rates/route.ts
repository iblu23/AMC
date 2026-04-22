import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import {
    refreshExchangeRatesFromExternal,
    getCurrentExchangeRates,
} from '@/server/services/exchangeRatesService';
import { log } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/**
 * GET /api/cron/exchange-rates — Scheduled exchange rate refresh.
 * Triggered every 4 hours by Vercel Cron. Automatically monitored by Sentry Crons
 * via `automaticVercelMonitors: true` in next.config.ts.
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

    await refreshExchangeRatesFromExternal({ bypassCooldown: true });
    const snapshot = await getCurrentExchangeRates({ allowExternalRefresh: false });

    log.info('Cron: exchange rate refresh completed', {
        source: snapshot.source,
        stale: snapshot.stale,
        rateCount: Object.keys(snapshot.rates).length,
    });

    return NextResponse.json({
        success: true,
        data: {
            source: snapshot.source,
            stale: snapshot.stale,
            fetchedAt: snapshot.fetchedAt,
            rateCount: Object.keys(snapshot.rates).length,
        },
    });
}

export const GET = withErrorHandling(handler, { route: '/api/cron/exchange-rates' });
