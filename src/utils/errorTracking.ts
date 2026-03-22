import { logger } from '@/lib/client-logger';
import '../types/global.d';
import { sanitizeSensitiveString, sanitizeSensitiveValue } from '@/lib/sanitizeSensitiveData';

const isProduction = process.env.NODE_ENV === 'production';

/** Lazily resolve Sentry — returns null when the SDK is not loaded. */
function getSentry(): typeof import('@sentry/nextjs') | null {
    try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        return require('@sentry/nextjs') as typeof import('@sentry/nextjs');
    } catch {
        return null;
    }
}

interface ErrorContext {
    tags?: Record<string, string>;
    extra?: Record<string, unknown>;
    user?: Record<string, string>;
}

interface ErrorLog {
    message: string;
    stack?: string;
    timestamp: number;
    context?: ErrorContext;
    level: 'error' | 'warning' | 'info';
}

class ErrorTracker {
    private errors: ErrorLog[];
    private maxErrors: number;

    constructor() {
        this.errors = [];
        this.maxErrors = 100;
    }

    logError(error: Error, context?: ErrorContext): void {
        const errorLog: ErrorLog = {
            message: sanitizeSensitiveString(error.message),
            stack: isProduction || !error.stack ? undefined : sanitizeSensitiveString(error.stack),
            timestamp: Date.now(),
            context: sanitizeSensitiveValue(context) as ErrorContext | undefined,
            level: 'error',
        };

        this.errors.push(errorLog);

        if (this.errors.length > this.maxErrors) {
            this.errors.shift();
        }

        // Forward to Sentry when available
        const sentry = getSentry();
        if (sentry) {
            sentry.captureException(error, {
                tags: context?.tags,
                extra: context?.extra,
            });
        }

        if (!isProduction) {
            logger.error('[Error Tracker]', { error: errorLog });
        }
    }

    logWarning(message: string, context?: ErrorContext): void {
        const warningLog: ErrorLog = {
            message: sanitizeSensitiveString(message),
            timestamp: Date.now(),
            context: sanitizeSensitiveValue(context) as ErrorContext | undefined,
            level: 'warning',
        };

        this.errors.push(warningLog);

        if (!isProduction) {
            logger.warn('[Warning Tracker]', { error: warningLog });
        }
    }

    logInfo(message: string, context?: ErrorContext): void {
        const infoLog: ErrorLog = {
            message: sanitizeSensitiveString(message),
            timestamp: Date.now(),
            context: sanitizeSensitiveValue(context) as ErrorContext | undefined,
            level: 'info',
        };

        if (!isProduction) {
            logger.info('[Info Tracker]', { error: infoLog });
        }
    }

    getErrors(): ErrorLog[] {
        return [...this.errors];
    }

    clearErrors(): void {
        this.errors = [];
    }
}

export const errorTracker = new ErrorTracker();

export const captureException = (error: Error, context?: ErrorContext): void => {
    errorTracker.logError(error, context);
};

export const captureMessage = (
    message: string,
    level: 'error' | 'warning' | 'info' = 'info',
    context?: ErrorContext
): void => {
    if (level === 'error') {
        errorTracker.logError(new Error(message), context);
    } else if (level === 'warning') {
        errorTracker.logWarning(message, context);
    } else {
        errorTracker.logInfo(message, context);
    }
};

export const withErrorBoundary = <T extends (...args: unknown[]) => unknown>(
    fn: T,
    context?: ErrorContext
): ((...args: Parameters<T>) => ReturnType<T>) => {
    return (...args: Parameters<T>): ReturnType<T> => {
        try {
            const result = fn(...args);
            if (result instanceof Promise) {
                return result.catch((error: Error) => {
                    captureException(error, context);
                    throw error;
                }) as ReturnType<T>;
            }
            return result as ReturnType<T>;
        } catch (error) {
            captureException(error as Error, context);
            throw error;
        }
    };
};
