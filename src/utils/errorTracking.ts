import '../types/global.d';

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
            message: error.message,
            stack: error.stack,
            timestamp: Date.now(),
            context,
            level: 'error',
        };

        this.errors.push(errorLog);

        if (this.errors.length > this.maxErrors) {
            this.errors.shift();
        }

        if (process.env.NODE_ENV === 'development') {
            console.error('[Error Tracker]', errorLog);
        }

        this.sendToSentry(errorLog);
    }

    logWarning(message: string, context?: ErrorContext): void {
        const warningLog: ErrorLog = {
            message,
            timestamp: Date.now(),
            context,
            level: 'warning',
        };

        this.errors.push(warningLog);

        if (process.env.NODE_ENV === 'development') {
            console.warn('[Warning Tracker]', warningLog);
        }
    }

    logInfo(message: string, context?: ErrorContext): void {
        const infoLog: ErrorLog = {
            message,
            timestamp: Date.now(),
            context,
            level: 'info',
        };

        if (process.env.NODE_ENV === 'development') {
            console.info('[Info Tracker]', infoLog);
        }
    }

    sendToSentry(errorLog: ErrorLog): void {
        if (typeof window !== 'undefined' && 'Sentry' in window && window.Sentry) {
            const Sentry = window.Sentry;
            const error = new Error(errorLog.message);
            error.stack = errorLog.stack;

            Sentry.captureException(error, {
                tags: errorLog.context?.tags,
                extra: errorLog.context?.extra,
                user: errorLog.context?.user,
            });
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
