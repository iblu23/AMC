'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { log } from '../lib/logger';

interface ErrorBoundaryProps {
    children: ReactNode;
    fallback?: ReactNode;
    onError?: (error: Error, errorInfo: ErrorInfo) => void;
    resetOnPropsChange?: boolean;
    resetKeys?: Array<string | number>;
}

interface ErrorBoundaryState {
    hasError: boolean;
    referenceId: string;
}

let previousOnError: OnErrorEventHandler | null = null;
let previousOnUnhandledRejection: ((this: Window, ev: PromiseRejectionEvent) => unknown) | null =
    null;

type CrashWindow = Window & {
    __amcCrashHandlersInstalled?: boolean;
};

function createReferenceId(): string {
    const stamp = Date.now().toString(36);
    const random = Math.random().toString(36).slice(2, 8);
    return `${stamp}-${random}`;
}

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

function normalizeError(value: unknown, fallbackMessage: string): Error {
    if (value instanceof Error) {
        return value;
    }

    if (typeof value === 'string') {
        return new Error(value);
    }

    return new Error(fallbackMessage);
}

function installGlobalCrashHandlers(): void {
    if (typeof window === 'undefined') {
        return;
    }

    const crashWindow = window as CrashWindow;
    if (crashWindow.__amcCrashHandlersInstalled) {
        return;
    }

    crashWindow.__amcCrashHandlersInstalled = true;
    previousOnError = window.onerror;
    previousOnUnhandledRejection = window.onunhandledrejection;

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
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    private previousResetKeys?: Array<string | number>;

    constructor(props: ErrorBoundaryProps) {
        super(props);
        this.state = {
            hasError: false,
            referenceId: '',
        };
        this.previousResetKeys = props.resetKeys;
    }

    componentDidMount(): void {
        installGlobalCrashHandlers();
    }

    static getDerivedStateFromError(): ErrorBoundaryState {
        return {
            hasError: true,
            referenceId: createReferenceId(),
        };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
        const route = typeof window === 'undefined' ? 'unknown' : window.location.pathname;

        log.error('React render crash', {
            route,
            requestId: getClientRequestId(),
            stack: error.stack,
            error,
            referenceId: this.state.referenceId,
            componentStack: errorInfo.componentStack,
        });

        if (this.props.onError) {
            this.props.onError(error, errorInfo);
        }
    }

    componentDidUpdate(previousProps: ErrorBoundaryProps): void {
        if (!this.state.hasError) {
            this.previousResetKeys = this.props.resetKeys;
            return;
        }

        if (this.props.resetOnPropsChange && previousProps.children !== this.props.children) {
            this.resetBoundary();
            return;
        }

        if (this.props.resetKeys && this.previousResetKeys) {
            const changed = this.props.resetKeys.some(
                (key, index) => this.previousResetKeys?.[index] !== key
            );

            if (changed) {
                this.resetBoundary();
                return;
            }
        }

        this.previousResetKeys = this.props.resetKeys;
    }

    private resetBoundary(): void {
        this.setState({
            hasError: false,
            referenceId: '',
        });
    }

    render(): ReactNode {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }

            return (
                <div role="alert" style={{ padding: '2rem', textAlign: 'center' }}>
                    Something went wrong. Reference ID: {this.state.referenceId}
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
