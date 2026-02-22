import { drizzle } from 'drizzle-orm/neon-serverless';
import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';
import * as schema from './schema';
import { log } from '@/lib/logger';

const DATABASE_URL =
    process.env.DATABASE_URL ||
    process.env.data_DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.data_POSTGRES_URL;

const RESOLVED_DATABASE_URL: string = (() => {
    if (!DATABASE_URL) {
        throw new Error('DATABASE_URL is not set');
    }
    return DATABASE_URL;
})();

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

// Configure WebSocket for Neon serverless
neonConfig.webSocketConstructor = ws;

const isVercel = !!process.env.VERCEL;

// Singleton pool for serverless — reused across invocations in the same container
const globalForDb = globalThis as unknown as { _drizzlePool?: Pool };

function createPool(): Pool {
    const nextPool = new Pool({
        connectionString: normalizeSslMode(RESOLVED_DATABASE_URL),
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

// Export pool for advanced use cases
export { pool };

// Helper function for response formatting (backward compatibility with existing code)
export function success<T>(data: T, meta?: Record<string, unknown>) {
    return Response.json({ success: true, data, ...meta });
}

export function error(message: string, status = 400) {
    return Response.json({ success: false, error: message }, { status });
}
