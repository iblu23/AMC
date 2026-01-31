class ErrorTracker {
    constructor() {
        this.errors = [];
        this.maxErrors = 100;
    }

    logError(error, context) {
        const errorLog = {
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

    logWarning(message, context) {
        const warningLog = {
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

    logInfo(message, context) {
        const infoLog = {
            message,
            timestamp: Date.now(),
            context,
            level: 'info',
        };

        if (import.meta.env.DEV) {
            console.info('[Info Tracker]', infoLog);
        }
    }

    sendToSentry(errorLog) {
        if (typeof window !== 'undefined' && 'Sentry' in window) {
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

    getErrors() {
        return [...this.errors];
    }

    clearErrors() {
        this.errors = [];
    }
}

export const errorTracker = new ErrorTracker();

export const captureException = (error, context) => {
    errorTracker.logError(error, context);
};

export const captureMessage = (message, level = 'info', context) => {
    if (level === 'error') {
        errorTracker.logError(new Error(message), context);
    } else if (level === 'warning') {
        errorTracker.logWarning(message, context);
    } else {
        errorTracker.logInfo(message, context);
    }
};

export const withErrorBoundary = (fn, context) => {
    return (...args) => {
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
            captureException(error, context);
            throw error;
        }
    };
};
