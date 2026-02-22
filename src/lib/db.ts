import pg from 'pg';
import { Pool as NeonPool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';

// Configure WebSocket for Neon
neonConfig.webSocketConstructor = ws;

// Note: wsProxy is NOT set - letting Neon handle WebSocket URLs automatically
// Custom wsProxy was causing 'wss://wss//' malformed URLs in production

// Add connection timeout handling
neonConfig.pipelineConnect = false;
neonConfig.pipelineTLS = false;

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

// Add error handling for pool events
pool.on('error', (err) => {
    console.error('Database pool error:', {
        error: err.message,
        stack: err.stack,
        severity: (err as any).severity,
        code: (err as any).code,
    });
    
    // Don't exit the process, just log the error
    // The connection retry logic in the query function will handle reconnections
});

pool.on('connect', () => {
    console.debug('New database client connected');
});

pool.on('remove', () => {
    console.debug('Database client removed');
});

if (!isVercel) {
    globalForDb._pgPool = pool;
}

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
    text: string,
    params?: unknown[]
): Promise<pg.QueryResult<T>> {
    try {
        const result = await pool.query<T>(text, params);
        return result;
    } catch (error) {
        console.error('Database query error:', {
            query: text,
            params: params ? '[REDACTED]' : undefined,
            error: error instanceof Error ? error.message : error,
            stack: error instanceof Error ? error.stack : undefined,
        });
        
        // If it's a connection error, try to recreate the pool
        if (error instanceof Error && (
            error.message.includes('Connection terminated') ||
            error.message.includes('ECONNRESET') ||
            error.message.includes('timeout')
        )) {
            console.warn('Connection error detected, attempting to reconnect...');
            try {
                // Force close current connections
                if (!isVercel && globalForDb._pgPool) {
                    await globalForDb._pgPool.end();
                    delete globalForDb._pgPool;
                }
                
                // Create new pool
                const newPool = new PoolClass({
                    ...connectionConfig,
                    max: isVercel ? 1 : 10,
                    idleTimeoutMillis: isVercel ? 5000 : 30000,
                    connectionTimeoutMillis: isVercel ? 10000 : 5000,
                } as pg.PoolConfig);
                
                if (!isVercel) {
                    globalForDb._pgPool = newPool;
                }
                
                // Retry the query with new pool
                return await newPool.query<T>(text, params);
            } catch (retryError) {
                console.error('Failed to reconnect to database:', retryError);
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
