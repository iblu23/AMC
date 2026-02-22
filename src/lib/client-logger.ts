/**
 * Client-side logger utility
 * Silenced in production builds (NODE_ENV === 'production')
 * Errors are still logged to console.error for debugging purposes
 */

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
    appVersion: string;
}

const isProduction = typeof process !== 'undefined' && process.env.NODE_ENV === 'production';
const isDev = !isProduction;
const APP_VERSION = typeof process !== 'undefined' && process.env.NEXT_PUBLIC_APP_VERSION ? process.env.NEXT_PUBLIC_APP_VERSION : 'unknown';

function resolveRoute(): string {
    if (typeof window !== 'undefined' && window.location?.pathname) {
        return window.location.pathname;
    }
    return 'unknown';
}

function buildLogEntry(level: LogLevel, message: string, context?: LogContext): LogEntry {
    const normalizedError = context?.error instanceof Error ? context.error : null;
    const stack = context?.stack ?? normalizedError?.stack ?? null;

    return {
        timestamp: new Date().toISOString(),
        level,
        message,
        environment: isProduction ? 'production' : 'development',
        route: context?.route ?? resolveRoute(),
        requestId: context?.requestId ?? 'unknown',
        stack,
        appVersion: APP_VERSION,
    };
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

    // Errors always log, even in production, but structured
    error: (message: string, context?: LogContext): void => {
        const entry = buildLogEntry('error', message, context);
        console.error(JSON.stringify(entry));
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
