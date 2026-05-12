/**
 * Admin FX Daily Snapshot Endpoint
 *
 * Allows administrators to manually trigger a daily exchange-rate snapshot.
 * Useful for bootstrapping the first snapshot and for back-filling missed dates.
 *
 * POST /api/admin/fx/snapshot
 *   Body (optional JSON): { businessDate?: "YYYY-MM-DD", force?: boolean }
 *
 * GET /api/admin/fx/snapshot
 *   Returns the most recent daily snapshot (read-only).
 */

import { NextRequest, NextResponse } from 'next/server';
import { log } from '@/lib/logger';
import {
    takeDailySnapshot,
    ensureFxSnapshotHydrated,
    type DailySnapshotResult,
} from '@/server/services/exchangeRatesService';
import { listFxDailySnapshots } from '@/server/repositories/fxDailySnapshots.repository';
import { requireSuperAdminOnly } from '@/app/api/_lib/adminAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest): Promise<Response> {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) {
        return auth.response;
    }
    const startedAt = Date.now();

    let body: { businessDate?: string; force?: boolean } = {};
    try {
        const text = await request.text();
        if (text.trim()) {
            body = JSON.parse(text) as typeof body;
        }
    } catch {
        return NextResponse.json({ success: false, error: 'Invalid JSON body' }, { status: 400 });
    }

    const { businessDate, force = false } = body;

    log.info('admin:fx_snapshot:trigger', { businessDate, force });

    await ensureFxSnapshotHydrated();

    try {
        const result: DailySnapshotResult = await takeDailySnapshot({ businessDate, force });
        const elapsedMs = Date.now() - startedAt;

        log.info('admin:fx_snapshot:completed', {
            businessDate: result.businessDate,
            revision: result.revision,
            rateCount: result.rateCount,
            isFallback: result.isFallback,
            elapsedMs,
        });

        return NextResponse.json({ success: true, data: { ...result, elapsedMs } });
    } catch (error) {
        const elapsedMs = Date.now() - startedAt;
        const errorMsg = error instanceof Error ? error.message : String(error);

        log.error('admin:fx_snapshot:failed', { error: errorMsg, elapsedMs });

        return NextResponse.json(
            { success: false, error: errorMsg, elapsedMs },
            { status: 500 }
        );
    }
}

export async function GET(request: NextRequest): Promise<Response> {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) {
        return auth.response;
    }

    const limitParam = request.nextUrl.searchParams.get('limit');
    const limit = limitParam ? Math.min(parseInt(limitParam, 10) || 30, 90) : 10;

    const rows = await listFxDailySnapshots(limit);

    return NextResponse.json({
        success: true,
        data: {
            snapshots: rows.map((r) => ({
                id: r.id,
                businessDate: r.businessDate,
                revision: r.revision,
                source: r.source,
                rateCount: r.rateCount,
                isFallback: r.isFallback === 1,
                fetchedAt: r.fetchedAt,
                capturedAt: r.capturedAt.toISOString(),
            })),
            total: rows.length,
        },
    });
}
