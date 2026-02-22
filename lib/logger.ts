type LogLevel = 'info' | 'warn' | 'error' | 'debug';

type Primitive = string | number | boolean | null;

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
    gitCommit: string;
    metadata?: Record<string, unknown>;
}

const ENVIRONMENT = process.env.NODE_ENV ?? 'development';
const APP_VERSION =
    process.env.NEXT_PUBLIC_APP_VERSION ?? process.env.npm_package_version ?? 'unknown';
const GIT_COMMIT =
    process.env.NEXT_PUBLIC_GIT_COMMIT ?? process.env.VERCEL_GIT_COMMIT_SHA ?? 'unknown';
const DEBUG_ENABLED = ENVIRONMENT !== 'production' || process.env.NEXT_DEBUG === 'true';
const PRODUCTION_INFO_ENABLED = process.env.NEXT_ENABLE_PROD_INFO_LOGS === 'true';

const REDACTED = '[REDACTED]';
const SENSITIVE_KEY_PATTERN = /(password|pass|token|secret|authorization|cookie|api[_-]?key)/i;

function isPrimitive(value: unknown): value is Primitive {
    return (
        value === null ||
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
    );
}

function sanitizeValue(value: unknown): unknown {
    if (isPrimitive(value)) {
        return value;
    }

    if (value instanceof Error) {
        return {
            name: value.name,
            message: value.message,
            stack: value.stack ?? null,
        };
    }

    if (Array.isArray(value)) {
        return value.map((item) => sanitizeValue(item));
    }

    if (value && typeof value === 'object') {
        const sanitized: Record<string, unknown> = {};
        for (const [key, nestedValue] of Object.entries(value)) {
            if (SENSITIVE_KEY_PATTERN.test(key)) {
                sanitized[key] = REDACTED;
            } else {
                sanitized[key] = sanitizeValue(nestedValue);
            }
        }
        return sanitized;
    }

    return String(value);
}

function resolveRoute(context?: LogContext): string {
    if (typeof context?.route === 'string' && context.route.length > 0) {
        return context.route;
    }

    if (typeof window !== 'undefined' && window.location?.pathname) {
        return window.location.pathname;
    }

    return 'unknown';
}

function resolveRequestId(context?: LogContext): string {
    if (typeof context?.requestId === 'string' && context.requestId.length > 0) {
        return context.requestId;
    }

    return 'unknown';
}

function normalizeError(error: unknown): Error | null {
    if (error instanceof Error) {
        return error;
    }

    if (typeof error === 'string' && error.length > 0) {
        return new Error(error);
    }

    return null;
}

function buildMetadata(context?: LogContext): Record<string, unknown> | undefined {
    if (!context) {
        return undefined;
    }

    const { route: _route, requestId: _requestId, stack: _stack, error: _error, ...rest } = context;
    const keys = Object.keys(rest);
    if (keys.length === 0) {
        return undefined;
    }

    const metadata: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(rest)) {
        metadata[key] = sanitizeValue(value);
    }

    return metadata;
}

function emit(entry: LogEntry): void {
    if (ENVIRONMENT === 'production') {
        if (entry.level === 'error') {
            console.error(JSON.stringify(entry));
            return;
        }

        if (entry.level === 'warn') {
            console.warn(JSON.stringify(entry));
            return;
        }

        if (!PRODUCTION_INFO_ENABLED) {
            return;
        }
    }

    const payload = JSON.stringify(entry);

    if (entry.level === 'error') {
        console.error(payload);
        return;
    }

    if (entry.level === 'warn') {
        console.warn(payload);
        return;
    }

    if (entry.level === 'debug') {
        console.debug(payload);
        return;
    }

    console.info(payload);
}

function write(level: LogLevel, message: string, context?: LogContext): void {
    if (level === 'debug' && !DEBUG_ENABLED) {
        return;
    }

    const normalizedError = normalizeError(context?.error);
    const stack = context?.stack ?? normalizedError?.stack ?? null;

    const entry: LogEntry = {
        timestamp: new Date().toISOString(),
        level,
        message,
        environment: ENVIRONMENT,
        route: resolveRoute(context),
        requestId: resolveRequestId(context),
        stack,
        appVersion: APP_VERSION,
        gitCommit: GIT_COMMIT,
    };

    const metadata = buildMetadata(context);
    if (metadata) {
        entry.metadata = metadata;
    }

    emit(entry);
}

export const log = {
    info(message: string, context?: LogContext): void {
        write('info', message, context);
    },
    warn(message: string, context?: LogContext): void {
        write('warn', message, context);
    },
    error(message: string, context?: LogContext): void {
        write('error', message, context);
    },
    debug(message: string, context?: LogContext): void {
        write('debug', message, context);
    },
};

export type { LogContext, LogEntry, LogLevel };
