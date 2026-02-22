import pg from 'pg';
import { Pool as NeonPool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';

neonConfig.webSocketConstructor = ws;

const DATABASE_URL =
    process.env.DATABASE_URL ||
    process.env.data_DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.data_POSTGRES_URL;

const connectionConfig = DATABASE_URL
    ? {
          connectionString: DATABASE_URL,
          ssl:
              process.env.DB_SSL === 'false'
                  ? false
                  : DATABASE_URL.includes('localhost') || DATABASE_URL.includes('127.0.0.1')
                    ? false
                    : { rejectUnauthorized: false },
      }
    : {
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT || '5432'),
          database: process.env.DB_NAME || 'amc',
          user: process.env.DB_USER || 'postgres',
          password: process.env.DB_PASSWORD || 'postgres',
          ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      };

const isVercel = !!process.env.VERCEL;
const PoolClass = isVercel ? NeonPool : pg.Pool;

// Singleton pool for serverless — reused across invocations in the same container
const globalForDb = globalThis as unknown as { _pgPool?: InstanceType<typeof PoolClass> };

export const pool =
    globalForDb._pgPool ??
    new PoolClass({
        ...connectionConfig,
        max: isVercel ? 1 : 10,
        idleTimeoutMillis: isVercel ? 5000 : 30000,
        connectionTimeoutMillis: isVercel ? 10000 : 5000,
    } as pg.PoolConfig);

if (!isVercel) {
    globalForDb._pgPool = pool;
}

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
    text: string,
    params?: unknown[]
): Promise<pg.QueryResult<T>> {
    return pool.query<T>(text, params);
}

export function success<T>(data: T, meta?: Record<string, unknown>) {
    return Response.json({ success: true, data, ...meta });
}

export function error(message: string, status = 400) {
    return Response.json({ success: false, error: message }, { status });
}
