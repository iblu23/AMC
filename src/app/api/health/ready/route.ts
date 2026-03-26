import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '../../../../../lib/withErrorHandling';
import { pool, query, getCircuitBreakerStatus } from '@/db/drizzle';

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

        // --- Schema check for critical tables ---
        const schemaStart = performance.now();
        try {
            const schemaResult = await query<{
                table_name: string;
                column_name: string;
            }>(
                `SELECT table_name, column_name
                 FROM information_schema.columns
                 WHERE table_schema = 'public'
                   AND table_name IN ('news', 'patients', 'gallery_section_photos', 'gallery_sections')
                 ORDER BY table_name, ordinal_position`
            );
            const tableColumns: Record<string, string[]> = {};
            for (const row of schemaResult.rows) {
                (tableColumns[row.table_name] ??= []).push(row.column_name);
            }

            const expectedColumns: Record<string, string[]> = {
                news: [
                    'id',
                    'title',
                    'slug',
                    'content',
                    'image_url',
                    'image_alt',
                    'is_published',
                    'created_at',
                ],
                patients: ['id', 'first_name', 'last_name', 'is_active', 'created_at'],
                gallery_section_photos: ['id', 'section_key', 'url', 'order_index', 'created_at'],
                gallery_sections: ['id', 'section_key', 'title', 'is_active'],
            };

            const missing: Record<string, string[]> = {};
            for (const [table, cols] of Object.entries(expectedColumns)) {
                const actual = tableColumns[table] ?? [];
                const missingCols = cols.filter((c) => !actual.includes(c));
                if (missingCols.length > 0 || actual.length === 0) {
                    missing[table] = actual.length === 0 ? ['TABLE_MISSING'] : missingCols;
                }
            }

            const hasMissing = Object.keys(missing).length > 0;
            checks.schema = {
                status: hasMissing ? 'error' : 'ok',
                latencyMs: Math.round(performance.now() - schemaStart),
                ...(hasMissing
                    ? { error: 'Missing columns', details: { missing } }
                    : { details: { tables: Object.keys(tableColumns) } }),
            };
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'unknown';
            checks.schema = {
                status: 'error',
                latencyMs: Math.round(performance.now() - schemaStart),
                error: msg,
            };
        }

        // --- Redis (optional) ---
        const redisUrl = process.env.REDIS_URL || process.env.KV_URL;
        if (redisUrl) {
            checks.redis = { status: 'ok', details: { configured: true } };
        } else {
            checks.redis = { status: 'ok', details: { configured: false, note: 'not required' } };
        }

        // --- Circuit breaker ---
        const cbStatus = getCircuitBreakerStatus();
        checks.circuitBreaker = {
            status: cbStatus.state === 'open' ? 'error' : 'ok',
            details: {
                state: cbStatus.state,
                recentErrors: cbStatus.recentErrors,
                openedAt: cbStatus.openedAt,
                pool: cbStatus.poolStats,
            },
            ...(cbStatus.state === 'open'
                ? { error: 'Circuit breaker is open — DB connections failing' }
                : {}),
        };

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
