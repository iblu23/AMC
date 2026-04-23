/**
 * Client-side logger utility
 * Silenced in production builds (NODE_ENV === 'production')
 */

import { sanitizeSensitiveString } from './sanitizeSensitiveData';

type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogContext {
    route?: string;
    requestId?: string;
    stack?: string;
    error?: unknown;
    [key: string]: unknown;
}

interface LogEntry {
    timestamp: string;
    level: LogLevel;
    message: string;
    environment: string;
    route: string;
    requestId: string;
    stack: string | null;
    [key: string]: unknown;
}

const isProduction = typeof process !== 'undefined' && process.env.NODE_ENV === 'production';
const isDev = !isProduction;

const OMITTED_CONTEXT_KEYS = new Set(['route', 'requestId', 'stack', 'error']);

function resolveRoute(): string {
    if (typeof window !== 'undefined' && window.location?.pathname) {
        return window.location.pathname;
    }
    return 'unknown';
}

function buildLogEntry(level: LogLevel, message: string, context?: LogContext): LogEntry {
    const normalizedError = context?.error instanceof Error ? context.error : null;
    const rawStack = context?.stack ?? normalizedError?.stack ?? null;
    const stack = isProduction || rawStack === null ? null : sanitizeSensitiveString(rawStack);

    const base: LogEntry = {
        timestamp: new Date().toISOString(),
        level,
        message: isProduction ? 'Client error' : sanitizeSensitiveString(message),
        environment: isProduction ? 'production' : 'development',
        route: context?.route ?? resolveRoute(),
        requestId: context?.requestId ?? 'unknown',
        stack,
    };

    // In development, attach extra context fields so errors like
    // "API response parse failed" include responsePreview / status / method.
    if (!isProduction && context) {
        for (const [key, value] of Object.entries(context)) {
            if (!OMITTED_CONTEXT_KEYS.has(key) && value !== undefined) {
                base[key] = value;
            }
        }
    }

    return base;
}

export const logger = {
    log: (...args: unknown[]): void => {
        if (isDev) {
            console.info(...args);
        }
    },

    info: (message: string, context?: LogContext): void => {
        if (isDev) {
            const entry = buildLogEntry('info', message, context);
            console.info(JSON.stringify(entry));
        }
    },

    warn: (message: string, context?: LogContext): void => {
        if (isDev) {
            const entry = buildLogEntry('warn', message, context);
            console.warn(JSON.stringify(entry));
        }
    },

    debug: (message: string, context?: LogContext): void => {
        if (isDev) {
            const entry = buildLogEntry('debug', message, context);
            console.debug(JSON.stringify(entry));
        }
    },

    // Errors: structured logging in development, silent beacon in production.
    // The cross-browser compat layer (crossBrowserCompat.ts) suppresses known
    // benign errors at the console level. Genuine errors are captured by the
    // ErrorBoundary and sent to the server-side logger.
error: (message: string, context?: LogContext): void => {
        if (isDev) {
            try {
                const entry = buildLogEntry('error', message, context);
                // eslint-disable-next-line no-console
                console.error(JSON.stringify(entry));
            } catch {
                // Fallback if serialization fails — avoid triggering ErrorBoundary loop.
                // eslint-disable-next-line no-console
                console.error('[logger] Error:', message);
            }
        }
        // In production, errors are handled by ErrorBoundary + server logger.
        // No console.error output to achieve zero-error console deployment.
    },

    // Group methods (no-op in production)
    group: (label: string): void => {
        if (isDev) {
            console.group(label);
        }
    },

    groupEnd: (): void => {
        if (isDev) {
            console.groupEnd();
        }
    },

    time: (label: string): void => {
        if (isDev) {
            console.time(label);
        }
    },

    timeEnd: (label: string): void => {
        if (isDev) {
            console.timeEnd(label);
        }
    },
};

// Default export for convenience
export default logger;

// Re-export server logger types for compatibility
export type { LogContext, LogEntry, LogLevel };
