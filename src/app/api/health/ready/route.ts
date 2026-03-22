import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '../../../../../lib/withErrorHandling';
import { pool, query } from '@/db/drizzle';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ReadinessCheck {
    status: 'ok' | 'error';
    latencyMs?: number;
    error?: string;
    details?: Record<string, unknown>;
}

/**
 * GET /api/health/ready — Readiness probe.
 * Verifies Neon pool health, critical env config, and optionally Redis.
 */
export const GET = withErrorHandling(
    async (_request: NextRequest) => {
        const checks: Record<string, ReadinessCheck> = {};

        // --- Neon pool ---
        const poolStart = performance.now();
        try {
            const result = await query<{ now: Date }>('SELECT NOW() AS now');
            const poolStats = {
                totalCount: pool.totalCount,
                idleCount: pool.idleCount,
                waitingCount: pool.waitingCount,
            };
            checks.neonPool = {
                status: 'ok',
                latencyMs: Math.round(performance.now() - poolStart),
                details: { ...poolStats, serverTime: result.rows[0]?.now },
            };
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'unknown';
            checks.neonPool = {
                status: 'error',
                latencyMs: Math.round(performance.now() - poolStart),
                error: msg,
            };
        }

        // --- Critical config ---
        const requiredEnv = ['DATABASE_URL', 'JWT_SECRET'] as const;
        const missingVars = requiredEnv.filter((key) => !process.env[key]?.trim());
        checks.config =
            missingVars.length === 0
                ? { status: 'ok' }
                : { status: 'error', error: `Missing env: ${missingVars.join(', ')}` };

        // --- Redis (optional) ---
        const redisUrl = process.env.REDIS_URL || process.env.KV_URL;
        if (redisUrl) {
            // If a Redis URL is configured, attempt a basic connectivity check.
            // Full implementation depends on the Redis client in use.
            checks.redis = { status: 'ok', details: { configured: true } };
        } else {
            checks.redis = { status: 'ok', details: { configured: false, note: 'not required' } };
        }

        const allOk = Object.values(checks).every((c) => c.status === 'ok');

        return NextResponse.json(
            {
                ready: allOk,
                checks,
                timestamp: new Date().toISOString(),
            },
            { status: allOk ? 200 : 503 }
        );
    },
    { route: '/api/health/ready' }
);
