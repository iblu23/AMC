import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { pool, query, getCircuitBreakerStatus, POOL_MAX_CONNECTIONS } from '@/db/drizzle';
import {
    getDatabasePoolerConnectionHint,
    getConnectionHostname,
    isLocalDatabaseConnectionString,
} from '@/db/connectionConfig';
import {
    getConnectionAcquisitionMetrics,
    getPoolUtilization,
    getQueryPerformanceMetrics,
} from '@/db/queryMonitor';
import { getDistributedCacheMetrics } from '@/lib/cache/distributed';
import { getDistributedRateLimitMetrics } from '@/server/utils/distributedRateLimit';

function resolveRawDatabaseUrl(): string | undefined {
    const v =
        process.env.DATABASE_URL ||
        process.env.data_DATABASE_URL ||
        process.env.POSTGRES_URL ||
        process.env.data_POSTGRES_URL;
    return v?.trim() || undefined;
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ReadinessCheck {
    status: 'ok' | 'error';
    latencyMs?: number;
    error?: string;
    details?: Record<string, unknown>;
}

const instanceStartedAt = Date.now();
let requestCount = 0;

/**
 * GET /api/health/ready — Readiness probe.
 * Verifies Neon pool health, critical env config, and optionally Redis.
 * Pinged every 5 min by Vercel cron to keep at least 1 Lambda warm.
 */
export const GET = withErrorHandling(
    async (_request: NextRequest) => {
        const isColdStart = requestCount === 0;
        requestCount++;

        const checks: Record<string, ReadinessCheck> = {};

        const rawDbUrl = resolveRawDatabaseUrl();
        const poolerHint = getDatabasePoolerConnectionHint(rawDbUrl);
        const upstashConfigured = Boolean(
            process.env.UPSTASH_REDIS_REST_URL?.trim() && process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
        );
        const wafMode = (process.env.WAF_MODE ?? 'monitor').trim().toLowerCase();

        const dbHost = getConnectionHostname(rawDbUrl);
        const looksLikeNeonHost = dbHost ? /\.neon\.tech$/i.test(dbHost) : false;

        const prodMissingPooler =
            Boolean(process.env.VERCEL) &&
            process.env.VERCEL_ENV === 'production' &&
            !!rawDbUrl &&
            looksLikeNeonHost &&
            !poolerHint.likelyPooler &&
            !isLocalDatabaseConnectionString(rawDbUrl);

        checks.capacityHints = {
            status: 'ok',
            details: {
                databasePoolerLikely: poolerHint.likelyPooler,
                databasePoolerDetail: poolerHint.detail,
                distributedRateLimitConfigured: upstashConfigured,
                wafMode,
                vercelEnv: process.env.VERCEL_ENV ?? null,
            },
            ...(prodMissingPooler
                ? {
                      error:
                          'Production Neon DATABASE_URL should use a pooler hostname for serverless — see ai-docs/concurrent-capacity-runbook.md',
                  }
                : {}),
        };

        if (prodMissingPooler) {
            checks.capacityHints.status = 'error';
        }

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

        // --- Pool utilization ---
        const poolUtil = getPoolUtilization(pool, POOL_MAX_CONNECTIONS);
        checks.poolUtilization = {
            status:
                poolUtil.utilizationPct > 90
                    ? 'error'
                    : poolUtil.utilizationPct > 75
                      ? 'error'
                      : 'ok',
            details: {
                total: poolUtil.total,
                idle: poolUtil.idle,
                waiting: poolUtil.waiting,
                max: poolUtil.max,
                utilizationPct: poolUtil.utilizationPct,
            },
            ...(poolUtil.utilizationPct > 90
                ? { error: `Pool utilization critical: ${poolUtil.utilizationPct}%` }
                : poolUtil.waiting > 5
                  ? { error: `High waiting connections: ${poolUtil.waiting}` }
                  : {}),
        };

        // --- Query performance ---
        const queryPerf = getQueryPerformanceMetrics();
        checks.queryPerformance = {
            status: queryPerf.p95Ms > 1000 ? 'error' : queryPerf.p95Ms > 500 ? 'error' : 'ok',
            details: {
                totalQueries: queryPerf.totalQueries,
                p50Ms: queryPerf.p50Ms,
                p95Ms: queryPerf.p95Ms,
                p99Ms: queryPerf.p99Ms,
                windowStartedAt: queryPerf.windowStartedAt,
                topSlowCount: queryPerf.topSlow.length,
            },
            ...(queryPerf.p95Ms > 1000
                ? { error: `p95 query latency critical: ${queryPerf.p95Ms}ms` }
                : queryPerf.p95Ms > 500
                  ? { error: `p95 query latency warning: ${queryPerf.p95Ms}ms` }
                  : {}),
        };

        // --- Connection acquisition latency / queue pressure ---
        const acquisition = getConnectionAcquisitionMetrics();
        checks.connectionAcquisition = {
            status:
                acquisition.p95Ms > 1000 || acquisition.timeouts > 0
                    ? 'error'
                    : acquisition.p95Ms > 350
                      ? 'error'
                      : 'ok',
            details: {
                attempts: acquisition.attempts,
                successes: acquisition.successes,
                failures: acquisition.failures,
                timeouts: acquisition.timeouts,
                p50Ms: acquisition.p50Ms,
                p95Ms: acquisition.p95Ms,
                p99Ms: acquisition.p99Ms,
                windowStartedAt: acquisition.windowStartedAt,
                topSlowCount: acquisition.topSlow.length,
            },
            ...(acquisition.timeouts > 0
                ? { error: `Connection acquisition timeouts observed: ${acquisition.timeouts}` }
                : acquisition.p95Ms > 1000
                  ? { error: `Connection acquisition p95 critical: ${acquisition.p95Ms}ms` }
                  : acquisition.p95Ms > 350
                    ? { error: `Connection acquisition p95 warning: ${acquisition.p95Ms}ms` }
                    : {}),
        };

        // --- Distributed cache hit/miss telemetry ---
        const cacheMetrics = getDistributedCacheMetrics();
        checks.distributedCache = {
            status: cacheMetrics.hitRatio < 0.2 && cacheMetrics.reads >= 100 ? 'error' : 'ok',
            details: cacheMetrics,
            ...(cacheMetrics.hitRatio < 0.2 && cacheMetrics.reads >= 100
                ? {
                      error: `Distributed cache hit ratio low: ${Math.round(cacheMetrics.hitRatio * 100)}%`,
                  }
                : {}),
        };

        // --- Distributed rate-limit fallback telemetry ---
        const distributedRateLimitMetrics = getDistributedRateLimitMetrics();
        checks.distributedRateLimit = {
            status:
                distributedRateLimitMetrics.errorFallbackCount > 20 &&
                distributedRateLimitMetrics.windowRequests > 100
                    ? 'error'
                    : 'ok',
            details: distributedRateLimitMetrics,
            ...(distributedRateLimitMetrics.errorFallbackCount > 20 &&
            distributedRateLimitMetrics.windowRequests > 100
                ? {
                      error: 'Distributed limiter frequently falling back to in-memory mode',
                  }
                : {}),
        };

        const allOk = Object.values(checks).every((c) => c.status === 'ok');

        return NextResponse.json(
            {
                ready: allOk,
                checks,
                instance: {
                    coldStart: isColdStart,
                    uptimeMs: Date.now() - instanceStartedAt,
                    requestCount,
                },
                timestamp: new Date().toISOString(),
            },
            { status: allOk ? 200 : 503 }
        );
    },
    { route: '/api/health/ready' }
);
