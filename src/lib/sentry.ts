import * as Sentry from '@sentry/react';

export const initSentry = () => {
    const dsn = typeof process !== 'undefined' && process.env.NEXT_PUBLIC_SENTRY_DSN;
    const environment = (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT) || 'production';
    const enableErrorTracking = typeof process !== 'undefined' && process.env.NEXT_PUBLIC_ENABLE_ERROR_TRACKING === 'true';

    if (enableErrorTracking && dsn && environment === 'production') {
        Sentry.init({
            dsn,
            environment,

            tracesSampleRate: 0.1,

            release: (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_APP_VERSION) || 'unknown',

            beforeSend(event, hint) {
                if (typeof process !== 'undefined' && process.env.NODE_ENV === 'development') {
                    console.error('Sentry event (dev mode):', event, hint);
                    return null;
                }

                if (event.exception) {
                    const error = hint.originalException;

                    if (error instanceof Error && error.message.includes('adsbygoogle')) {
                        return null;
                    }
                }

                return event;
            },

            ignoreErrors: [
                'top.GLOBALS',
                'chrome-extension://',
                'moz-extension://',
                "Can't find variable: ZiteReader",
                'jigsaw is not defined',
                'ComboSearch is not defined',
                'NetworkError',
                'Failed to fetch',
                'ResizeObserver loop limit exceeded',
                'ResizeObserver loop completed with undelivered notifications',
            ],
        });
    } else if (typeof process !== 'undefined' && process.env.NODE_ENV === 'development') {
        console.log('Sentry disabled in development mode');
    }
};

export const SentryErrorBoundary = Sentry.ErrorBoundary;
