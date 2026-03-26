'use client';
import { logger } from '@/lib/client-logger';
import { initCrossBrowserCompat } from '@/lib/crossBrowserCompat';
import {
    shouldReportError,
    getOccurrenceCount,
    getClientSessionContext,
} from '@/lib/errorDeduplication';

import { Component, ErrorInfo, ReactNode } from 'react';
import { sanitizeSensitiveString } from '@/lib/sanitizeSensitiveData';

interface ErrorBoundaryProps {
    children: ReactNode;
    fallback?: ReactNode;
    onError?: (error: Error, errorInfo: ErrorInfo) => void;
    resetOnPropsChange?: boolean;
    resetKeys?: Array<string | number>;
}

interface ErrorBoundaryState {
    hasError: boolean;
    error?: Error;
    errorInfo?: ErrorInfo;
    eventId?: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    private resetTimeoutId?: number;
    private prevResetKeys?: Array<string | number>;
    private static compatInitialized = false;

    constructor(props: ErrorBoundaryProps) {
        super(props);
        this.state = { hasError: false };
        this.prevResetKeys = props.resetKeys;

        // Initialize cross-browser compat once (idempotent, safe to call multiple times)
        if (!ErrorBoundary.compatInitialized && typeof window !== 'undefined') {
            ErrorBoundary.compatInitialized = true;
            initCrossBrowserCompat();
        }
    }

    static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
        const isProduction = process.env.NODE_ENV === 'production';

        return {
            hasError: true,
            error: isProduction ? undefined : error,
            eventId: `error-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
        const isProduction = process.env.NODE_ENV === 'production';

        // Deduplicate: only report each unique error once per session
        const isFirstOccurrence = shouldReportError(error);
        const occurrenceCount = getOccurrenceCount(error);
        const sessionContext = getClientSessionContext();

        // Enhanced error logging with more context
        const errorData = {
            error: sanitizeSensitiveString(error.toString()),
            stack: isProduction ? undefined : error.stack,
            componentStack: isProduction ? undefined : errorInfo.componentStack,
            errorBoundary: this.constructor.name,
            timestamp: new Date().toISOString(),
            url: isProduction
                ? undefined
                : typeof window !== 'undefined'
                  ? window.location.href
                  : 'SSR',
            userAgent: isProduction
                ? undefined
                : typeof navigator !== 'undefined'
                  ? navigator.userAgent
                  : 'SSR',
            viewport:
                !isProduction && typeof window !== 'undefined'
                    ? {
                          width: window.innerWidth,
                          height: window.innerHeight,
                      }
                    : null,
            occurrenceCount,
            isFirstOccurrence,
            sessionContext,
        };

        if (isFirstOccurrence) {
            if (!isProduction) {
                logger.error('Error caught by boundary:', { error: errorData });
            } else {
                logger.error('Error caught by boundary:', {
                    eventId: this.state.eventId,
                    timestamp: errorData.timestamp,
                    occurrenceCount,
                    sessionContext,
                });
            }
        }

        // Call custom error handler if provided
        if (this.props.onError) {
            this.props.onError(error, errorInfo);
        }

        this.setState({ errorInfo: isProduction ? undefined : errorInfo });
    }

    componentDidUpdate(prevProps: ErrorBoundaryProps) {
        const { resetKeys } = this.props;
        const { hasError } = this.state;

        // Auto-reset on prop changes if enabled
        if (hasError && this.props.resetOnPropsChange) {
            if (prevProps.children !== this.props.children) {
                this.resetErrorBoundary();
            }
        }

        // Reset on resetKeys change
        if (hasError && resetKeys && this.prevResetKeys) {
            const hasResetKeyChanged = resetKeys.some(
                (key, index) => this.prevResetKeys?.[index] !== key
            );

            if (hasResetKeyChanged) {
                this.resetErrorBoundary();
            }
        }

        this.prevResetKeys = resetKeys;
    }

    resetErrorBoundary = () => {
        if (this.resetTimeoutId) {
            window.clearTimeout(this.resetTimeoutId);
        }

        this.resetTimeoutId = window.setTimeout(() => {
            this.setState({
                hasError: false,
                error: undefined,
                errorInfo: undefined,
                eventId: undefined,
            });
        }, 100);
    };

    componentWillUnmount() {
        if (this.resetTimeoutId) {
            window.clearTimeout(this.resetTimeoutId);
        }
    }

    private handleReload = () => {
        // Clear any cached data before reload
        if ('caches' in window) {
            caches.keys().then((names) => {
                names.forEach((name) => {
                    caches.delete(name);
                });
            });
        }

        // Clear localStorage error flags
        try {
            localStorage.removeItem('react-error-recovery');
        } catch (_e) {
            // Ignore localStorage errors
        }

        window.location.reload();
    };

    private handleGoHome = () => {
        window.location.href = '/';
    };

    private handleReportError = () => {
        const { error, errorInfo, eventId } = this.state;

        if (!error) return;

        const errorReport = {
            eventId,
            error: sanitizeSensitiveString(error.toString()),
            stack:
                process.env.NODE_ENV === 'production' || !error.stack
                    ? undefined
                    : sanitizeSensitiveString(error.stack),
            componentStack:
                process.env.NODE_ENV === 'production' ? undefined : errorInfo?.componentStack,
            timestamp: new Date().toISOString(),
            url: process.env.NODE_ENV === 'production' ? undefined : window.location.href,
            userAgent: process.env.NODE_ENV === 'production' ? undefined : navigator.userAgent,
        };

        // Copy to clipboard for easy reporting
        navigator.clipboard
            ?.writeText(JSON.stringify(errorReport, null, 2))
            .then(() => {
                alert(
                    'Raport błędu został skopiowany do schowka. Możesz go wysłać do zespołu technicznego.'
                );
            })
            .catch(() => {
                alert('Nie udało się skopiować raportu. Sprawdź konsolę przeglądarki.');
            });
    };

    render(): ReactNode {
        if (this.state.hasError) {
            // Use custom fallback if provided
            if (this.props.fallback !== undefined) {
                return this.props.fallback;
            }

            const isProduction = process.env.NODE_ENV === 'production';
            const { error, errorInfo, eventId } = this.state;

            // Minimal fallback for production
            if (isProduction) {
                return (
                    <div className="min-h-screen flex items-center justify-center bg-background px-4">
                        <div className="text-center max-w-md">
                            <div className="mb-6">
                                <div className="w-16 h-16 mx-auto bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
                                    <svg
                                        className="w-8 h-8 text-red-600 dark:text-red-400"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        aria-hidden="true"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                                        />
                                    </svg>
                                </div>
                            </div>
                            <h1 className="text-2xl font-light text-slate-900 dark:text-white mb-4">
                                Coś poszło nie tak
                            </h1>
                            <p className="text-slate-600 dark:text-slate-400 mb-8 text-sm">
                                Przepraszamy za niedogodności. Wystąpił nieoczekiwany błąd podczas
                                ładowania strony.
                            </p>
                            <div className="flex flex-col sm:flex-row gap-3 justify-center">
                                <button
                                    onClick={this.handleReload}
                                    className="px-6 py-3 bg-primary text-white rounded-full text-sm font-medium hover:bg-primary/90 transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                                >
                                    Odśwież stronę
                                </button>
                                <button
                                    onClick={this.handleGoHome}
                                    className="px-6 py-3 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white rounded-full text-sm font-medium hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2"
                                >
                                    Strona główna
                                </button>
                            </div>
                            {eventId && (
                                <p className="mt-6 text-xs text-slate-700 dark:text-slate-300">
                                    ID błędu: {eventId}
                                </p>
                            )}
                        </div>
                    </div>
                );
            }

            // Detailed error UI for development
            return (
                <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
                    <div className="text-center max-w-2xl w-full">
                        <div className="mb-6">
                            <div className="w-20 h-20 mx-auto bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
                                <svg
                                    className="w-10 h-10 text-red-600 dark:text-red-400"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    aria-hidden="true"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                                    />
                                </svg>
                            </div>
                        </div>

                        <h1 className="text-3xl font-light text-slate-900 dark:text-white mb-4">
                            Wystąpił błąd aplikacji
                        </h1>
                        <p className="text-slate-600 dark:text-slate-400 mb-8">
                            Poniżej znajdziesz szczegółowe informacje o błędzie (tryb deweloperski).
                        </p>

                        {error && (
                            <div className="text-left mb-6 p-6 bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-200 dark:border-red-800">
                                <h2 className="font-medium text-red-800 dark:text-red-200 mb-3">
                                    Szczegóły błędu:
                                </h2>
                                <div className="space-y-4">
                                    <div>
                                        <h3 className="text-sm font-medium text-red-700 dark:text-red-300 mb-1">
                                            Komunikat:
                                        </h3>
                                        <p className="text-sm text-red-600 dark:text-red-400 font-mono bg-red-100 dark:bg-red-900/20 p-2 rounded">
                                            {error.message}
                                        </p>
                                    </div>

                                    {error.stack && (
                                        <div>
                                            <h3 className="text-sm font-medium text-red-700 dark:text-red-300 mb-1">
                                                Stack trace:
                                            </h3>
                                            <pre className="text-xs overflow-auto text-red-600 dark:text-red-400 font-mono bg-red-100 dark:bg-red-900/20 p-2 rounded max-h-40">
                                                {error.stack}
                                            </pre>
                                        </div>
                                    )}

                                    {errorInfo?.componentStack && (
                                        <div>
                                            <h3 className="text-sm font-medium text-red-700 dark:text-red-300 mb-1">
                                                Component stack:
                                            </h3>
                                            <pre className="text-xs overflow-auto text-red-600 dark:text-red-400 font-mono bg-red-100 dark:bg-red-900/20 p-2 rounded max-h-40">
                                                {errorInfo.componentStack}
                                            </pre>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="flex flex-wrap gap-3 justify-center">
                            <button
                                onClick={this.resetErrorBoundary}
                                className="px-6 py-3 bg-green-600 text-white rounded-full text-sm font-medium hover:bg-green-700 transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                            >
                                Spróbuj ponownie
                            </button>
                            <button
                                onClick={this.handleReload}
                                className="px-6 py-3 bg-primary text-white rounded-full text-sm font-medium hover:bg-primary/90 transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                            >
                                Odśwież stronę
                            </button>
                            <button
                                onClick={this.handleGoHome}
                                className="px-6 py-3 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white rounded-full text-sm font-medium hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2"
                            >
                                Strona główna
                            </button>
                            <button
                                onClick={this.handleReportError}
                                className="px-6 py-3 bg-blue-600 text-white rounded-full text-sm font-medium hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                            >
                                Kopiuj raport
                            </button>
                        </div>

                        {eventId && (
                            <div className="mt-8 pt-6 border-t border-transparent">
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    <span className="font-medium">ID błędu:</span> {eventId}
                                </p>
                                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                                    Możesz użyć tego ID podczas zgłaszania błędu
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

// HOC for easier usage
export function withErrorBoundary<P extends object>(
    Component: React.ComponentType<P>,
    errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>
) {
    const WrappedComponent = (props: P) => (
        <ErrorBoundary {...errorBoundaryProps}>
            <Component {...props} />
        </ErrorBoundary>
    );

    WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;

    return WrappedComponent;
}

// Hook for manual error reporting
export function useErrorHandler() {
    return (error: Error, errorInfo?: string) => {
        // Create a synthetic error boundary-like error report
        logger.error('Manual error report:', { error, errorInfo });
    };
}
