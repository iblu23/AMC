import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool, type QueryResult, type QueryResultRow } from 'pg';
import * as schema from './schema';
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

const isVercel = !!process.env.VERCEL;

const connectionConfig = DATABASE_URL
    ? {
          connectionString: normalizeSslMode(DATABASE_URL),
          ssl: false,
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

// Singleton pool for serverless — reused across invocations in the same container
const globalForDb = globalThis as unknown as { _drizzlePool?: Pool };

function createPool(): Pool {
    const nextPool = new Pool({
        ...connectionConfig,
        max: isVercel ? 3 : 10,
        idleTimeoutMillis: isVercel ? 10000 : 30000,
        connectionTimeoutMillis: isVercel ? 20000 : 5000,
    });

    nextPool.on('error', (err: Error & { code?: string; severity?: string }) => {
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

    return nextPool;
}

const pool = globalForDb._drizzlePool ?? createPool();
globalForDb._drizzlePool = pool;

// Create Drizzle instance with schema for relations and type safety
export const db = drizzle(pool, { schema, logger: process.env.NODE_ENV === 'development' });

export async function query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[]
): Promise<QueryResult<T>> {
    return pool.query<T>(text, params);
}

// Export pool for advanced use cases
export { pool };

// Helper function for response formatting (backward compatibility with existing code)
export function success<T>(data: T, meta?: Record<string, unknown>) {
    return Response.json({ success: true, data, ...meta });
}

export function error(message: string, status = 400) {
    return Response.json({ success: false, error: message }, { status });
}
