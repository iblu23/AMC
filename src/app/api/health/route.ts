import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '../../../../lib/withErrorHandling';
import { query } from '@/db/drizzle';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const startedAt = Date.now();

/**
 * GET /api/health — Liveness probe.
 * Returns DB connectivity, memory usage, and uptime.
 */
export const GET = withErrorHandling(
    async (_request: NextRequest) => {
        const checks: Record<string, { status: string; latencyMs?: number; error?: string }> = {};

        // --- DB connectivity ---
        const dbStart = performance.now();
        try {
            await query('SELECT 1');
            checks.database = { status: 'ok', latencyMs: Math.round(performance.now() - dbStart) };
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'unknown';
            checks.database = {
                status: 'error',
                latencyMs: Math.round(performance.now() - dbStart),
                error: msg,
            };
        }

        // --- Memory ---
        const mem = process.memoryUsage();
        checks.memory = {
            status: 'ok',
        };

        // --- Uptime ---
        const uptimeSeconds = Math.round((Date.now() - startedAt) / 1000);

        const healthy = checks.database.status === 'ok';

        return NextResponse.json(
            {
                status: healthy ? 'healthy' : 'degraded',
                uptime: uptimeSeconds,
                checks,
                memory: {
                    rssBytes: mem.rss,
                    heapUsedBytes: mem.heapUsed,
                    heapTotalBytes: mem.heapTotal,
                },
                timestamp: new Date().toISOString(),
            },
            { status: healthy ? 200 : 503 }
        );
    },
    { route: '/api/health' }
);
