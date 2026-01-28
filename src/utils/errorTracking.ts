interface ErrorContext {
    user?: {
        id?: string;
        email?: string;
    };
    tags?: Record<string, string>;
    extra?: Record<string, unknown>;
}

interface ErrorLog {
    message: string;
    stack?: string;
    timestamp: number;
    context?: ErrorContext;
    level: 'error' | 'warning' | 'info';
}

class ErrorTracker {
    private errors: ErrorLog[] = [];
    private maxErrors = 100;

    logError(error: Error, context?: ErrorContext) {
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

        if (import.meta.env.DEV) {
            console.error('[Error Tracker]', errorLog);
        }

        this.sendToSentry(errorLog);
    }

    logWarning(message: string, context?: ErrorContext) {
        const warningLog: ErrorLog = {
            message,
            timestamp: Date.now(),
            context,
            level: 'warning',
        };

        this.errors.push(warningLog);

        if (import.meta.env.DEV) {
            console.warn('[Warning Tracker]', warningLog);
        }
    }

    logInfo(message: string, context?: ErrorContext) {
        const infoLog: ErrorLog = {
            message,
            timestamp: Date.now(),
            context,
            level: 'info',
        };

        if (import.meta.env.DEV) {
            console.info('[Info Tracker]', infoLog);
        }
    }

    private sendToSentry(errorLog: ErrorLog) {
        if (typeof window !== 'undefined' && 'Sentry' in window) {
            const Sentry = (
                window as unknown as {
                    Sentry: { captureException: (error: Error, context?: unknown) => void };
                }
            ).Sentry;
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

    clearErrors() {
        this.errors = [];
    }
}

export const errorTracker = new ErrorTracker();

export const captureException = (error: Error, context?: ErrorContext) => {
    errorTracker.logError(error, context);
};

export const captureMessage = (
    message: string,
    level: 'error' | 'warning' | 'info' = 'info',
    context?: ErrorContext
) => {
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
): T => {
    return ((...args: Parameters<T>) => {
        try {
            const result = fn(...args);
            if (result instanceof Promise) {
                return result.catch((error) => {
                    captureException(error, context);
                    throw error;
                });
            }
            return result;
        } catch (error) {
            captureException(error as Error, context);
            throw error;
        }
    }) as T;
};
