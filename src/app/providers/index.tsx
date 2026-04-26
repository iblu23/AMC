'use client';

import { Suspense, useEffect, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { LocaleProvider } from '@/contexts/LocaleContext';

const LazyPostFcpProvider = dynamic(
    () =>
        import('./PostFcpProviders').then((mod) => ({
            default: mod.PostFcpProvidersContent,
        })),
    {
        ssr: false,
        loading: () => null,
    }
);

const LazyQueryProvider = dynamic(
    () =>
        import('./QueryProviders').then((mod) => ({
            default: mod.QueryProviders,
        })),
    {
        ssr: false,
        loading: () => null,
    }
);

type ProvidersProps = {
    children: ReactNode;
    enableQueryClient?: boolean;
    enablePostFcpProviders?: boolean;
};

type IdleWindow = Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
};

function useAfterIdle(timeout = 2500): boolean {
    const [ready, setReady] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const win = window as IdleWindow;
        let idleId: number | undefined;
        let timerId: number | undefined;

        if (typeof win.requestIdleCallback === 'function') {
            idleId = win.requestIdleCallback(() => setReady(true), { timeout });
        } else {
            timerId = window.setTimeout(() => setReady(true), timeout);
        }

        return () => {
            if (typeof idleId === 'number' && typeof win.cancelIdleCallback === 'function') {
                win.cancelIdleCallback(idleId);
            }
            if (typeof timerId === 'number') {
                window.clearTimeout(timerId);
            }
        };
    }, [timeout]);

    return ready;
}

function CriticalProvidersContent({
    children,
    enableQueryClient,
}: {
    children: ReactNode;
    enableQueryClient: boolean;
}) {
    return (
        <ErrorBoundary>
            <LocaleProvider>
                {enableQueryClient ? (
                    <Suspense fallback={children}>
                        <LazyQueryProvider>{children}</LazyQueryProvider>
                    </Suspense>
                ) : (
                    children
                )}
            </LocaleProvider>
        </ErrorBoundary>
    );
}

export function Providers({
    children,
    enableQueryClient = true,
    enablePostFcpProviders = true,
}: ProvidersProps) {
    const shouldMountPostFcpProviders = useAfterIdle();

    return (
        <CriticalProvidersContent enableQueryClient={enableQueryClient}>
            {enablePostFcpProviders && shouldMountPostFcpProviders ? (
                <Suspense fallback={children}>
                    <LazyPostFcpProvider>{children}</LazyPostFcpProvider>
                </Suspense>
            ) : (
                children
            )}
        </CriticalProvidersContent>
    );
}