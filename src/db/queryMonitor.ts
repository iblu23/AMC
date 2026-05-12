import type { Pool, PoolClient } from 'pg';
import { log } from '@/lib/logger';

// ---------------------------------------------------------------------------
// Configuration — thresholds from STABILITY_QUALITY_GUIDE.md Step 2A
// ---------------------------------------------------------------------------
const SLOW_QUERY_WARN_MS = 200;
const SLOW_QUERY_ERROR_MS = process.env.NODE_ENV === 'production' ? 1000 : 3000;
const POOL_STATS_INTERVAL_MS = 30_000;
const TOP_SLOW_QUERIES_COUNT = 10;
const MAX_LATENCY_SAMPLES = 10_000;
const METRICS_WINDOW_MS = 3_600_000; // 1 hour

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface QueryRecord {
    sql: string;
    durationMs: number;
    timestamp: number;
    table: string | null;
    queryType: string;
}

interface QueryMetrics {
    totalQueries: number;
    latencies: number[];
    topSlow: QueryRecord[];
    windowStart: number;
}

interface AcquisitionRecord {
    durationMs: number;
    waitingAtStart: number;
    timestamp: number;
}

interface AcquisitionMetrics {
    attempts: number;
    successes: number;
    failures: number;
    timeouts: number;
    latencies: number[];
    slowAcquisitions: AcquisitionRecord[];
    windowStart: number;
}

// ---------------------------------------------------------------------------
// Global singleton metrics (survives HMR + across Lambda invocations)
// ---------------------------------------------------------------------------
const globalForMetrics = globalThis as unknown as { _dbQueryMetrics?: QueryMetrics };
const globalForAcquisitionMetrics = globalThis as unknown as {
    _dbAcquisitionMetrics?: AcquisitionMetrics;
};

function getMetrics(): QueryMetrics {
    const now = Date.now();
    if (
        !globalForMetrics._dbQueryMetrics ||
        now - globalForMetrics._dbQueryMetrics.windowStart > METRICS_WINDOW_MS
    ) {
        globalForMetrics._dbQueryMetrics = {
            totalQueries: 0,
            latencies: [],
            topSlow: [],
            windowStart: now,
        };
    }
    return globalForMetrics._dbQueryMetrics;
}

function getAcquisitionMetrics(): AcquisitionMetrics {
    const now = Date.now();
    if (
        !globalForAcquisitionMetrics._dbAcquisitionMetrics ||
        now - globalForAcquisitionMetrics._dbAcquisitionMetrics.windowStart > METRICS_WINDOW_MS
    ) {
        globalForAcquisitionMetrics._dbAcquisitionMetrics = {
            attempts: 0,
            successes: 0,
            failures: 0,
            timeouts: 0,
            latencies: [],
            slowAcquisitions: [],
            windowStart: now,
        };
    }
    return globalForAcquisitionMetrics._dbAcquisitionMetrics;
}

// ---------------------------------------------------------------------------
// SQL parsing helpers
// ---------------------------------------------------------------------------
function extractSqlText(arg: unknown): string {
    if (typeof arg === 'string') return arg;
    if (arg && typeof arg === 'object' && 'text' in arg) {
        const text = (arg as { text?: unknown }).text;
        if (typeof text === 'string') return text;
    }
    return '';
}

function extractTable(sql: string): string | null {
    const match = sql.match(/\b(?:FROM|INTO|UPDATE|JOIN)\s+"?(\w+)"?/i);
    return match?.[1] ?? null;
}

function extractQueryType(sql: string): string {
    const trimmed = sql.trimStart().toUpperCase();
    if (trimmed.startsWith('SELECT')) return 'SELECT';
    if (trimmed.startsWith('INSERT')) return 'INSERT';
    if (trimmed.startsWith('UPDATE')) return 'UPDATE';
    if (trimmed.startsWith('DELETE')) return 'DELETE';
    if (trimmed.startsWith('BEGIN')) return 'BEGIN';
    if (trimmed.startsWith('COMMIT')) return 'COMMIT';
    if (trimmed.startsWith('ROLLBACK')) return 'ROLLBACK';
    return 'OTHER';
}

// ---------------------------------------------------------------------------
// Percentile computation
// ---------------------------------------------------------------------------
function computePercentile(sorted: number[], p: number): number {
    if (sorted.length === 0) return 0;
    const idx = Math.ceil((p / 100) * sorted.length) - 1;
    return sorted[Math.max(0, idx)] ?? 0;
}

// ---------------------------------------------------------------------------
// Metrics recording
// ---------------------------------------------------------------------------
function recordQueryLatency(sql: string, durationMs: number): void {
    const metrics = getMetrics();
    metrics.totalQueries++;
    metrics.latencies.push(durationMs);

    if (metrics.latencies.length > MAX_LATENCY_SAMPLES) {
        metrics.latencies = metrics.latencies.slice(-MAX_LATENCY_SAMPLES / 2);
    }

    const record: QueryRecord = {
        sql: sql.slice(0, 200),
        durationMs,
        timestamp: Date.now(),
        table: extractTable(sql),
        queryType: extractQueryType(sql),
    };

    if (
        metrics.topSlow.length < TOP_SLOW_QUERIES_COUNT ||
        durationMs > (metrics.topSlow[metrics.topSlow.length - 1]?.durationMs ?? 0)
    ) {
        metrics.topSlow.push(record);
        metrics.topSlow.sort((a, b) => b.durationMs - a.durationMs);
        if (metrics.topSlow.length > TOP_SLOW_QUERIES_COUNT) {
            metrics.topSlow = metrics.topSlow.slice(0, TOP_SLOW_QUERIES_COUNT);
        }
    }
}

const ACQUISITION_WARN_MS = 120;
// Production: fail fast on pool starvation. Non-production: allow Neon/serverless
// cold wake + TLS + first compile (e.g. Turbopack) without spamming console.error.
const ACQUISITION_ERROR_MS = process.env.NODE_ENV === 'production' ? 1000 : 10_000;
const ACQUISITION_TOP_SLOW_COUNT = 20;

function recordConnectionAcquisition(
    durationMs: number,
    waitingAtStart: number,
    error?: unknown
): void {
    const metrics = getAcquisitionMetrics();
    const rounded = Math.round(durationMs * 100) / 100;

    metrics.attempts += 1;
    if (error) {
        metrics.failures += 1;
    } else {
        metrics.successes += 1;
    }
    if (error instanceof Error && /timeout/i.test(error.message)) {
        metrics.timeouts += 1;
    }

    metrics.latencies.push(rounded);
    if (metrics.latencies.length > MAX_LATENCY_SAMPLES) {
        metrics.latencies = metrics.latencies.slice(-MAX_LATENCY_SAMPLES / 2);
    }

    if (
        metrics.slowAcquisitions.length < ACQUISITION_TOP_SLOW_COUNT ||
        rounded > (metrics.slowAcquisitions[metrics.slowAcquisitions.length - 1]?.durationMs ?? 0)
    ) {
        metrics.slowAcquisitions.push({
            durationMs: rounded,
            waitingAtStart,
            timestamp: Date.now(),
        });
        metrics.slowAcquisitions.sort((a, b) => b.durationMs - a.durationMs);
        if (metrics.slowAcquisitions.length > ACQUISITION_TOP_SLOW_COUNT) {
            metrics.slowAcquisitions = metrics.slowAcquisitions.slice(
                0,
                ACQUISITION_TOP_SLOW_COUNT
            );
        }
    }

    if (error) {
        log.warn('Database connection acquisition failed', {
            route: 'db/query-monitor',
            acquisitionMs: rounded,
            waitingAtStart,
            error: error instanceof Error ? error.message : String(error),
        });
        return;
    }

    if (rounded >= ACQUISITION_ERROR_MS) {
        log.error('CRITICAL slow database connection acquisition', {
            route: 'db/query-monitor',
            acquisitionMs: rounded,
            waitingAtStart,
        });
    } else if (rounded >= ACQUISITION_WARN_MS || waitingAtStart > 0) {
        log.warn('Elevated database connection acquisition latency', {
            route: 'db/query-monitor',
            acquisitionMs: rounded,
            waitingAtStart,
        });
    }
}

// ---------------------------------------------------------------------------
// Slow query logging
// ---------------------------------------------------------------------------
function onQueryComplete(sql: string, durationMs: number, queryError?: unknown): void {
    const rounded = Math.round(durationMs * 100) / 100;
    recordQueryLatency(sql, rounded);

    const table = extractTable(sql);
    const queryType = extractQueryType(sql);

    if (rounded >= SLOW_QUERY_ERROR_MS) {
        log.error('CRITICAL slow database query', {
            route: 'db/query-monitor',
            queryType,
            table: table ?? 'unknown',
            durationMs: rounded,
            sql: sql.slice(0, 300),
            ...(queryError
                ? {
                      queryError:
                          queryError instanceof Error ? queryError.message : String(queryError),
                  }
                : {}),
        });
    } else if (rounded >= SLOW_QUERY_WARN_MS) {
        log.warn('Slow database query detected', {
            route: 'db/query-monitor',
            queryType,
            table: table ?? 'unknown',
            durationMs: rounded,
            sql: sql.slice(0, 300),
        });
    }
}

// ---------------------------------------------------------------------------
// Client instrumentation — wraps PoolClient.query for timing
// ---------------------------------------------------------------------------
type GenericFn = (...args: unknown[]) => unknown;

function instrumentClient(client: PoolClient): void {
    const marker = client as unknown as Record<string, unknown>;
    if (marker.__qmInstrumented) return;
    marker.__qmInstrumented = true;

    const originalQuery: GenericFn = (client.query as GenericFn).bind(client);

    (client as unknown as Record<string, GenericFn>).query = function monitoredQuery(
        ...args: unknown[]
    ): unknown {
        const start = performance.now();
        const sqlText = extractSqlText(args[0]);

        // Callback form: last argument is a function
        const lastArg = args[args.length - 1];
        if (typeof lastArg === 'function') {
            const cb = lastArg as GenericFn;
            args[args.length - 1] = (...cbArgs: unknown[]) => {
                onQueryComplete(sqlText, performance.now() - start, cbArgs[0] || undefined);
                cb(...cbArgs);
            };
            return originalQuery(...args);
        }

        const result = originalQuery(...args);

        // Promise form
        if (result && typeof (result as { then?: unknown }).then === 'function') {
            return (result as Promise<unknown>).then(
                (r) => {
                    onQueryComplete(sqlText, performance.now() - start);
                    return r;
                },
                (e: unknown) => {
                    onQueryComplete(sqlText, performance.now() - start, e);
                    throw e;
                }
            );
        }

        // Submittable form (pg internal Query objects with EventEmitter)
        if (result && typeof (result as { on?: unknown }).on === 'function') {
            let completed = false;
            const finish = (err?: unknown) => {
                if (completed) return;
                completed = true;
                onQueryComplete(sqlText, performance.now() - start, err);
            };
            const emitter = result as { on: (event: string, listener: GenericFn) => void };
            emitter.on('end', () => finish());
            emitter.on('error', (err: unknown) => finish(err));
        }

        return result;
    };
}

// ---------------------------------------------------------------------------
// Pool connect instrumentation
// ---------------------------------------------------------------------------
function instrumentPoolConnect(pool: Pool): void {
    const prevConnect = pool.connect.bind(pool);

    pool.connect = function instrumentedConnect(
        callback?: (
            err: Error | undefined,
            client: PoolClient | undefined,
            done: (release?: boolean) => void
        ) => void
    ): Promise<PoolClient> | void {
        const startedAt = performance.now();
        const waitingAtStart = pool.waitingCount;

        if (callback) {
            (prevConnect as (cb: typeof callback) => void)(
                (
                    err: Error | undefined,
                    client: PoolClient | undefined,
                    done: (release?: boolean) => void
                ) => {
                    recordConnectionAcquisition(performance.now() - startedAt, waitingAtStart, err);
                    if (client) instrumentClient(client);
                    callback(err, client, done);
                }
            );
            return;
        }

        return (prevConnect() as Promise<PoolClient>).then(
            (client) => {
                recordConnectionAcquisition(performance.now() - startedAt, waitingAtStart);
                instrumentClient(client);
                return client;
            },
            (error: unknown) => {
                recordConnectionAcquisition(performance.now() - startedAt, waitingAtStart, error);
                throw error;
            }
        );
    } as Pool['connect'];
}

// ---------------------------------------------------------------------------
// Pool statistics emitter (every 30s)
// ---------------------------------------------------------------------------
const globalForTimer = globalThis as unknown as {
    _poolStatsTimer?: ReturnType<typeof setInterval>;
};

function startPoolStatsEmitter(pool: Pool, maxConnections: number): void {
    if (globalForTimer._poolStatsTimer) return;

    globalForTimer._poolStatsTimer = setInterval(() => {
        const total = pool.totalCount;
        const idle = pool.idleCount;
        const waiting = pool.waitingCount;
        const utilization = maxConnections > 0 ? Math.round((total / maxConnections) * 100) : 0;

        const level: 'error' | 'warn' | 'info' =
            utilization > 90 ? 'error' : utilization > 75 ? 'warn' : 'info';

        log[level]('Database pool statistics', {
            route: 'db/pool-monitor',
            poolTotal: total,
            poolIdle: idle,
            poolWaiting: waiting,
            poolMax: maxConnections,
            poolUtilizationPct: utilization,
        });

        if (waiting > 5) {
            log.error('CRITICAL: High waiting connections in database pool', {
                route: 'db/pool-monitor',
                poolWaiting: waiting,
                poolTotal: total,
                poolMax: maxConnections,
            });
        } else if (waiting > 2) {
            log.warn('Elevated waiting connections in database pool', {
                route: 'db/pool-monitor',
                poolWaiting: waiting,
                poolTotal: total,
                poolMax: maxConnections,
            });
        }
    }, POOL_STATS_INTERVAL_MS);

    if (globalForTimer._poolStatsTimer.unref) {
        globalForTimer._poolStatsTimer.unref();
    }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Instrument a pg Pool for query performance monitoring.
 * Call once after pool creation. Idempotent — safe on HMR re-execute.
 */
export function instrumentPool(pool: Pool, maxConnections: number): void {
    const marker = pool as unknown as Record<string, unknown>;
    if (marker.__queryMonitorInstrumented) return;
    marker.__queryMonitorInstrumented = true;

    instrumentPoolConnect(pool);
    startPoolStatsEmitter(pool, maxConnections);
}

/**
 * Returns current query performance metrics for the active hourly window.
 */
export function getQueryPerformanceMetrics(): {
    totalQueries: number;
    p50Ms: number;
    p95Ms: number;
    p99Ms: number;
    topSlow: Array<{
        sql: string;
        durationMs: number;
        timestamp: number;
        table: string | null;
        queryType: string;
    }>;
    windowStartedAt: string;
} {
    const metrics = getMetrics();
    const sorted = [...metrics.latencies].sort((a, b) => a - b);
    return {
        totalQueries: metrics.totalQueries,
        p50Ms: Math.round(computePercentile(sorted, 50)),
        p95Ms: Math.round(computePercentile(sorted, 95)),
        p99Ms: Math.round(computePercentile(sorted, 99)),
        topSlow: metrics.topSlow.map((r) => ({ ...r })),
        windowStartedAt: new Date(metrics.windowStart).toISOString(),
    };
}

export function getConnectionAcquisitionMetrics(): {
    attempts: number;
    successes: number;
    failures: number;
    timeouts: number;
    p50Ms: number;
    p95Ms: number;
    p99Ms: number;
    topSlow: AcquisitionRecord[];
    windowStartedAt: string;
} {
    const metrics = getAcquisitionMetrics();
    const sorted = [...metrics.latencies].sort((a, b) => a - b);
    return {
        attempts: metrics.attempts,
        successes: metrics.successes,
        failures: metrics.failures,
        timeouts: metrics.timeouts,
        p50Ms: Math.round(computePercentile(sorted, 50)),
        p95Ms: Math.round(computePercentile(sorted, 95)),
        p99Ms: Math.round(computePercentile(sorted, 99)),
        topSlow: metrics.slowAcquisitions.map((record) => ({ ...record })),
        windowStartedAt: new Date(metrics.windowStart).toISOString(),
    };
}

/**
 * Returns current pool utilization as a percentage.
 */
export function getPoolUtilization(
    pool: Pool,
    maxConnections: number
): {
    total: number;
    idle: number;
    waiting: number;
    max: number;
    utilizationPct: number;
} {
    return {
        total: pool.totalCount,
        idle: pool.idleCount,
        waiting: pool.waitingCount,
        max: maxConnections,
        utilizationPct:
            maxConnections > 0 ? Math.round((pool.totalCount / maxConnections) * 100) : 0,
    };
}
