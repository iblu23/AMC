import type { QueryResult, QueryResultRow } from 'pg';
import { pool } from '@/db/drizzle';
import { log } from '@/lib/logger';
export async function query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[]
): Promise<QueryResult<T>> {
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

        if (
            error instanceof Error &&
            (error.message.includes('Connection terminated') ||
                error.message.includes('ECONNRESET') ||
                error.message.includes('timeout'))
        ) {
            log.warn('Connection error detected, retrying query via Drizzle pool', {
                route: 'db/query',
            });
            try {
                await new Promise((resolve) => setTimeout(resolve, 150));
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
