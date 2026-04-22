import { drizzle } from 'drizzle-orm/node-postgres';
import type { NodePgClient } from 'drizzle-orm/node-postgres/session';
import { Pool, type PoolClient } from 'pg';
import * as schema from './schema';
import { log } from '@/lib/logger';
import { normalizeDatabaseConnectionString, resolveDatabaseSslConfig } from './connectionConfig';
import { instrumentPool } from './queryMonitor';

const DATABASE_URL =
    process.env.DATABASE_URL ||
    process.env.data_DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.data_POSTGRES_URL;

const isVercel = !!process.env.VERCEL;

const connectionConfig = DATABASE_URL
    ? {
          connectionString: normalizeDatabaseConnectionString(DATABASE_URL),
          ssl: resolveDatabaseSslConfig(DATABASE_URL),
          connectionTimeoutMillis: 10000,
          query_timeout: 30000,
          application_name: 'amc-next-gallery',
      }
    : {
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT || '5432', 10),
          database: process.env.DB_NAME || 'amc',
          user: process.env.DB_USER || 'postgres',
          password: process.env.DB_PASSWORD || 'postgres',
          ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
          connectionTimeoutMillis: 10000,
          query_timeout: 30000,
          application_name: 'amc-next-gallery',
      };

// ---------------------------------------------------------------------------
// Circuit Breaker — fast-fail when the pool is exhausted
// Tuned for mid-size premium clinic: 50–100 queries/sec
// ---------------------------------------------------------------------------
const CIRCUIT_BREAKER_ERROR_THRESHOLD = 5; // trips after 5 conn errors (tolerates transient blips)
const CIRCUIT_BREAKER_WINDOW_MS = 10_000; // 10s sliding window
const CIRCUIT_BREAKER_COOLDOWN_MS = 3_000; // 3s open → half-open (keeps downtime short for premium UX)

type CircuitState = 'closed' | 'open' | 'half-open';

interface CircuitBreakerState {
    state: CircuitState;
    errorTimestamps: number[];
    openedAt: number | null;
    halfOpenProbeInFlight: boolean;
    consecutiveSuccesses: number;
}

const globalForCb = globalThis as unknown as { _dbCircuitBreaker?: CircuitBreakerState };
const circuitBreaker: CircuitBreakerState = globalForCb._dbCircuitBreaker ?? {
    state: 'closed',
    errorTimestamps: [],
    openedAt: null,
    halfOpenProbeInFlight: false,
    consecutiveSuccesses: 0,
};
globalForCb._dbCircuitBreaker = circuitBreaker;

function getPoolStats(): { total: number; idle: number; waiting: number } {
    const p = globalForDb._drizzlePool;
    return {
        total: p?.totalCount ?? 0,
        idle: p?.idleCount ?? 0,
        waiting: p?.waitingCount ?? 0,
    };
}

function openCircuit(): void {
    circuitBreaker.state = 'open';
    circuitBreaker.openedAt = Date.now();
    circuitBreaker.halfOpenProbeInFlight = false;
    circuitBreaker.consecutiveSuccesses = 0;
    const stats = getPoolStats();
    log.error('Database circuit breaker OPENED — rejecting queries', {
        route: 'db/circuit-breaker',
        recentErrors: circuitBreaker.errorTimestamps.length,
        windowMs: CIRCUIT_BREAKER_WINDOW_MS,
        cooldownMs: CIRCUIT_BREAKER_COOLDOWN_MS,
        poolTotal: stats.total,
        poolIdle: stats.idle,
        poolWaiting: stats.waiting,
    });
}

function closeCircuit(): void {
    circuitBreaker.state = 'closed';
    circuitBreaker.openedAt = null;
    circuitBreaker.errorTimestamps = [];
    circuitBreaker.halfOpenProbeInFlight = false;
    circuitBreaker.consecutiveSuccesses = 0;
    const stats = getPoolStats();
    log.info('Database circuit breaker CLOSED — service recovered', {
        route: 'db/circuit-breaker',
        poolTotal: stats.total,
        poolIdle: stats.idle,
        poolWaiting: stats.waiting,
    });
}

function recordConnectionError(): void {
    const now = Date.now();
    circuitBreaker.consecutiveSuccesses = 0;

    if (circuitBreaker.state === 'half-open') {
        circuitBreaker.halfOpenProbeInFlight = false;
        openCircuit();
        return;
    }

    circuitBreaker.errorTimestamps.push(now);
    const cutoff = now - CIRCUIT_BREAKER_WINDOW_MS;
    circuitBreaker.errorTimestamps = circuitBreaker.errorTimestamps.filter((t) => t > cutoff);

    if (
        circuitBreaker.errorTimestamps.length >= CIRCUIT_BREAKER_ERROR_THRESHOLD &&
        circuitBreaker.state === 'closed'
    ) {
        openCircuit();
    }
}

function recordConnectionSuccess(): void {
    if (circuitBreaker.state === 'half-open') {
        circuitBreaker.consecutiveSuccesses++;
        circuitBreaker.halfOpenProbeInFlight = false;
        if (circuitBreaker.consecutiveSuccesses >= 2) {
            closeCircuit();
        }
    }
}

function evaluateCircuitState(): CircuitState {
    if (circuitBreaker.state === 'closed') return 'closed';

    if (circuitBreaker.state === 'open' && circuitBreaker.openedAt) {
        const elapsed = Date.now() - circuitBreaker.openedAt;
        if (elapsed >= CIRCUIT_BREAKER_COOLDOWN_MS) {
            circuitBreaker.state = 'half-open';
            circuitBreaker.halfOpenProbeInFlight = false;
            circuitBreaker.consecutiveSuccesses = 0;
            log.info('Database circuit breaker HALF-OPEN — allowing probe request', {
                route: 'db/circuit-breaker',
            });
            return 'half-open';
        }
    }

    return circuitBreaker.state;
}

export class DatabaseCircuitOpenError extends Error {
    public readonly statusCode = 503;
    constructor() {
        super('Database circuit breaker is open — service temporarily unavailable');
        this.name = 'DatabaseCircuitOpenError';
    }
}

export function getCircuitBreakerStatus(): {
    state: CircuitState;
    recentErrors: number;
    openedAt: number | null;
    poolStats: { total: number; idle: number; waiting: number };
} {
    evaluateCircuitState();
    return {
        state: circuitBreaker.state,
        recentErrors: circuitBreaker.errorTimestamps.length,
        openedAt: circuitBreaker.openedAt,
        poolStats: getPoolStats(),
    };
}

// Singleton pool for serverless — reused across invocations in the same container
export const POOL_MAX_CONNECTIONS = isVercel ? 15 : 10;

const globalForDb = globalThis as unknown as { _drizzlePool?: Pool };

function createPool(): Pool {
    const nextPool = new Pool({
        ...connectionConfig,
        max: POOL_MAX_CONNECTIONS,
        idleTimeoutMillis: isVercel ? 10000 : 30000,
        connectionTimeoutMillis: isVercel ? 20000 : 5000,
        keepAlive: true,
        keepAliveInitialDelayMillis: isVercel ? 10000 : 30000,
    });

    nextPool.on('error', (err: Error & { code?: string; severity?: string }) => {
        recordConnectionError();
        log.error('Drizzle database pool error', {
            route: 'db/pool',
            error: err.message,
            stack: err.stack,
            severity: err.severity,
            code: err.code,
        });
    });

    nextPool.on('connect', () => {
        log.debug('New Drizzle database client connected', {
            route: 'db/pool',
        });
    });

    nextPool.on('remove', () => {
        log.debug('Drizzle database client removed', {
            route: 'db/pool',
        });
    });

    // Wrap pool.connect to enforce circuit breaker on every connection acquisition
    const originalConnect = nextPool.connect.bind(nextPool);
    nextPool.connect = function circuitBreakerConnect(
        callback?: (
            err: Error | undefined,
            client: PoolClient | undefined,
            done: (release?: boolean) => void
        ) => void
    ): Promise<PoolClient> | void {
        const state = evaluateCircuitState();

        if (state === 'open') {
            const cbErr = new DatabaseCircuitOpenError();
            if (callback) {
                callback(cbErr, undefined as unknown as PoolClient, () => {});
                return;
            }
            return Promise.reject(cbErr);
        }

        if (state === 'half-open') {
            if (circuitBreaker.halfOpenProbeInFlight) {
                const cbErr = new DatabaseCircuitOpenError();
                if (callback) {
                    callback(cbErr, undefined as unknown as PoolClient, () => {});
                    return;
                }
                return Promise.reject(cbErr);
            }
            circuitBreaker.halfOpenProbeInFlight = true;
        }

        if (callback) {
            originalConnect(
                (
                    err: Error | undefined,
                    client: PoolClient | undefined,
                    done: (release?: boolean) => void
                ) => {
                    if (err) {
                        recordConnectionError();
                    } else {
                        recordConnectionSuccess();
                    }
                    callback(err, client, done);
                }
            );
            return;
        }

        return (originalConnect() as Promise<PoolClient>).then(
            (client) => {
                recordConnectionSuccess();
                return client;
            },
            (err: Error) => {
                recordConnectionError();
                throw err;
            }
        );
    } as Pool['connect'];

    return nextPool;
}

const pool = globalForDb._drizzlePool ?? createPool();
globalForDb._drizzlePool = pool;

// Query performance monitoring — Step 2A from STABILITY_QUALITY_GUIDE
instrumentPool(pool, POOL_MAX_CONNECTIONS);

// Keepalive — prevents Neon serverless compute from pausing during development.
// Sends a lightweight SELECT 1 every 4 minutes so cold-start latency is avoided.
if (!isVercel && process.env.NODE_ENV !== 'test') {
    const globalForKeepalive = globalThis as unknown as { _poolKeepaliveTimer?: ReturnType<typeof setInterval> };
    if (!globalForKeepalive._poolKeepaliveTimer) {
        globalForKeepalive._poolKeepaliveTimer = setInterval(() => {
            pool.query('SELECT 1').catch(() => { /* ignore keepalive failures */ });
        }, 4 * 60 * 1000);
        if (globalForKeepalive._poolKeepaliveTimer.unref) {
            globalForKeepalive._poolKeepaliveTimer.unref();
        }
    }
}

// Create Drizzle instance with schema for relations and type safety
// Cast needed: pnpm may hoist different @types/pg versions causing Pool type conflicts
export const db = drizzle(pool as unknown as NodePgClient, {
    schema,
    logger: process.env.NODE_ENV === 'development',
});

// Export pool for advanced use cases
export { pool };
export { query } from './query';

// Helper function for response formatting (backward compatibility with existing code)
export function success<T>(data: T, meta?: Record<string, unknown>) {
    return Response.json({ success: true, data, ...meta });
}

export function error(message: string, status = 400) {
    return Response.json({ success: false, error: message }, { status });
}
