import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
    children: ReactNode;
    fallback?: ReactNode;
}

interface ErrorBoundaryState {
    hasError: boolean;
    error?: Error;
    errorInfo?: ErrorInfo;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    constructor(props: ErrorBoundaryProps) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
        // Always log errors to help debug production issues
        console.error('Error caught by boundary:', error, errorInfo);

        this.setState({ errorInfo });
    }

    render(): ReactNode {
        if (this.state.hasError) {
            if (this.props.fallback !== undefined) {
                return this.props.fallback;
            }

            // In production, don't show error UI - just render nothing or a minimal fallback
            if (!import.meta.env.DEV) {
                return null;
            }

            // Only show detailed error UI in development
            return (
                <div className="min-h-screen flex items-center justify-center bg-background px-4">
                    <div className="text-center max-w-md">
                        <div className="mb-6">
                            <div className="w-20 h-20 mx-auto bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
                                <svg
                                    className="w-10 h-10 text-red-600 dark:text-red-400"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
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
                        <h1 className="text-3xl font-normal text-slate-900 dark:text-white mb-4">
                            Coś poszło nie tak
                        </h1>
                        <p className="text-slate-600 dark:text-slate-400 mb-8">
                            Przepraszamy za niedogodności. Wystąpił nieoczekiwany błąd.
                        </p>
                        {this.state.error && (
                            <details className="text-left mb-6 p-4 bg-red-50 dark:bg-red-900/10 rounded-lg">
                                <summary className="cursor-pointer font-normal text-red-600 dark:text-red-400 mb-2">
                                    Szczegóły błędu (tylko w trybie deweloperskim)
                                </summary>
                                <pre className="text-xs overflow-auto text-slate-700 dark:text-slate-300">
                                    {this.state.error.toString()}
                                    {this.state.errorInfo?.componentStack}
                                </pre>
                            </details>
                        )}
                        <div className="flex gap-4 justify-center">
                            <button
                                onClick={() => window.location.reload()}
                                className="px-6 py-3 bg-primary text-white rounded-full font-normal hover:bg-primary/90 transition-colors"
                            >
                                Odśwież stronę
                            </button>
                            <button
                                onClick={() => (window.location.href = '/')}
                                className="px-6 py-3 bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white rounded-full font-normal hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                            >
                                Strona główna
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
