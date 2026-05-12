import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import {
    takeDailySnapshot,
    ensureFxSnapshotHydrated,
} from '@/server/services/exchangeRatesService';
import { log } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/**
 * GET /api/cron/fx-daily-snapshot
 *
 * Triggered at 00:01 UTC daily by Vercel Cron (schedule: "1 0 * * *").
 * Captures the full exchange-rate snapshot for the current business day
 * (Europe/Warsaw clock). Falls back to the previous day's snapshot if NBP
 * is unavailable.
 *
 * Protected by Bearer CRON_SECRET — never call from public request paths.
 */
async function handler(request: NextRequest): Promise<Response> {
    const cronSecret = process.env.CRON_SECRET?.trim();
    if (!cronSecret) {
        log.error('security_event:missing_cron_secret_fx_daily_snapshot', {
            route: '/api/cron/fx-daily-snapshot',
        });
        return NextResponse.json({ error: 'Service unavailable' }, { status: 503 });
    }

    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const startedAt = Date.now();
    const force = request.nextUrl.searchParams.get('force') === 'true';

    log.info('fx_daily_snapshot:cron_invoked', {
        route: '/api/cron/fx-daily-snapshot',
        force,
    });

    await ensureFxSnapshotHydrated();

    try {
        const result = await takeDailySnapshot({ force });
        const elapsedMs = Date.now() - startedAt;

        log.info('fx_daily_snapshot:cron_completed', {
            businessDate: result.businessDate,
            revision: result.revision,
            rateCount: result.rateCount,
            isFallback: result.isFallback,
            source: result.source,
            elapsedMs,
        });

        return NextResponse.json({
            success: true,
            data: { ...result, elapsedMs },
        });
    } catch (error) {
        const elapsedMs = Date.now() - startedAt;
        const errorMsg = error instanceof Error ? error.message : String(error);

        log.error('fx_daily_snapshot:cron_failed', { error: errorMsg, elapsedMs });

        return NextResponse.json(
            { success: false, error: errorMsg, elapsedMs },
            { status: 500 }
        );
    }
}

export const GET = withErrorHandling(handler, { route: '/api/cron/fx-daily-snapshot' });
