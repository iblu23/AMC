import pg from 'pg';
import { log } from '@/lib/logger';

const DATABASE_URL =
    process.env.DATABASE_URL ||
    process.env.data_DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.data_POSTGRES_URL;

function normalizeSslMode(connectionString: string): string {
    if (connectionString.includes('uselibpqcompat=true')) {
        return connectionString;
    }

    if (/([?&])sslmode=(prefer|require|verify-ca)(?=(&|$))/i.test(connectionString)) {
        return connectionString.replace(
            /([?&])sslmode=(prefer|require|verify-ca)(?=(&|$))/i,
            '$1sslmode=verify-full'
        );
    }

    if (connectionString.includes('sslmode=')) {
        return connectionString;
    }

    return `${connectionString}${connectionString.includes('?') ? '&' : '?'}sslmode=verify-full`;
}

const connectionConfig = DATABASE_URL
    ? {
          connectionString: normalizeSslMode(DATABASE_URL),
          ssl: false, // sslmode is in the connection string
          // Add connection timeout and retry settings for WebSocket connections
          connectionTimeoutMillis: 10000,
          query_timeout: 30000,
          // Add application name for debugging
          application_name: 'amc-next-gallery',
      }
    : {
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT || '5432'),
          database: process.env.DB_NAME || 'amc',
          user: process.env.DB_USER || 'postgres',
          password: process.env.DB_PASSWORD || 'postgres',
          ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
          connectionTimeoutMillis: 10000,
          query_timeout: 30000,
          application_name: 'amc-next-gallery',
      };

const isVercel = !!process.env.VERCEL;

// Singleton pool for serverless — reused across invocations in the same container
const globalForDb = globalThis as unknown as { _pgPool?: pg.Pool };

function createPool(): pg.Pool {
    const nextPool = new pg.Pool({
        ...connectionConfig,
        max: isVercel ? 3 : 10,
        idleTimeoutMillis: isVercel ? 10000 : 30000,
        connectionTimeoutMillis: isVercel ? 20000 : 5000,
        keepAlive: true,
    } as pg.PoolConfig);

    nextPool.on('error', (err: Error & { code?: string; severity?: string }) => {
        log.error('Database pool error', {
            route: 'db/pool',
            error: err.message,
            stack: err.stack,
            severity: err.severity,
            code: err.code,
        });
    });

    nextPool.on('connect', () => {
        log.debug('New database client connected', {
            route: 'db/pool',
        });
    });

    nextPool.on('remove', () => {
        log.debug('Database client removed', {
            route: 'db/pool',
        });
    });

    return nextPool;
}

let pool = globalForDb._pgPool ?? createPool();
globalForDb._pgPool = pool;

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
    text: string,
    params?: unknown[]
): Promise<pg.QueryResult<T>> {
    try {
        const result = await pool.query<T>(text, params);
        return result;
    } catch (error) {
        log.error('Database query error', {
            route: 'db/query',
            query: text,
            params: params ? '[REDACTED]' : undefined,
            error: error instanceof Error ? error.message : error,
            stack: error instanceof Error ? error.stack : undefined,
        });

        // If it's a connection error, try to recreate the pool
        if (
            error instanceof Error &&
            (error.message.includes('Connection terminated') ||
                error.message.includes('ECONNRESET') ||
                error.message.includes('timeout'))
        ) {
            log.warn('Connection error detected, attempting reconnect', {
                route: 'db/query',
            });
            try {
                // Recreate pool and update singleton reference for subsequent requests.
                const previousPool = pool;
                pool = createPool();
                globalForDb._pgPool = pool;

                // Best-effort cleanup of old pool.
                previousPool.end().catch(() => undefined);

                // Tiny backoff to allow a fresh TCP session to establish.
                await new Promise((resolve) => setTimeout(resolve, 150));

                // Retry the query with fresh pool
                return await pool.query<T>(text, params);
            } catch (retryError) {
                log.error('Failed to reconnect to database', {
                    route: 'db/query',
                    error: retryError,
                });
                throw retryError;
            }
        }

        throw error;
    }
}

export function success<T>(data: T, meta?: Record<string, unknown>) {
    return Response.json({ success: true, data, ...meta });
}

export function error(message: string, status = 400) {
    return Response.json({ success: false, error: message }, { status });
}
