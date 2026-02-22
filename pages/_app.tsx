import type { AppProps } from 'next/app';
import { useEffect } from 'react';
import ErrorBoundary from '../components/ErrorBoundary';
import { log } from '../lib/logger';

type CrashWindow = Window & {
    __amcCrashHandlersInstalled?: boolean;
};

function getClientRequestId(): string {
    if (typeof window === 'undefined') {
        return 'unknown';
    }

    const existing = window.sessionStorage.getItem('amc-request-id');
    if (existing) {
        return existing;
    }

    const generated = crypto.randomUUID();
    window.sessionStorage.setItem('amc-request-id', generated);
    return generated;
}

function normalizeError(value: unknown, fallback: string): Error {
    if (value instanceof Error) {
        return value;
    }

    if (typeof value === 'string') {
        return new Error(value);
    }

    return new Error(fallback);
}

export default function App({ Component, pageProps }: AppProps) {
    useEffect(() => {
        const crashWindow = window as CrashWindow;
        if (crashWindow.__amcCrashHandlersInstalled) {
            return;
        }

        crashWindow.__amcCrashHandlersInstalled = true;

        const previousOnError = window.onerror;
        const previousOnUnhandledRejection = window.onunhandledrejection;

        window.onerror = (message, source, lineno, colno, error) => {
            const normalized = normalizeError(error ?? message, 'Client runtime crash');

            log.error('Client runtime crash', {
                route: window.location.pathname,
                requestId: getClientRequestId(),
                stack: normalized.stack,
                error: normalized,
                source: typeof source === 'string' ? source : 'unknown',
                line: lineno,
                column: colno,
            });

            if (typeof previousOnError === 'function') {
                return previousOnError(message, source, lineno, colno, error);
            }

            return false;
        };

        window.onunhandledrejection = (event: PromiseRejectionEvent) => {
            const normalized = normalizeError(event.reason, 'Unhandled promise rejection');

            log.error('Client unhandled rejection', {
                route: window.location.pathname,
                requestId: getClientRequestId(),
                stack: normalized.stack,
                error: normalized,
            });

            if (typeof previousOnUnhandledRejection === 'function') {
                return previousOnUnhandledRejection.call(window, event);
            }

            return false;
        };

        return () => {
            window.onerror = previousOnError;
            window.onunhandledrejection = previousOnUnhandledRejection;
            crashWindow.__amcCrashHandlersInstalled = false;
        };
    }, []);

    return (
        <ErrorBoundary>
            <Component {...pageProps} />
        </ErrorBoundary>
    );
}
