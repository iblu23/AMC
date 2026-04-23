'use client';

import { Suspense, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { ErrorBoundary } from '@/components/ErrorBoundary';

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

function CriticalProvidersContent({ children }: { children: ReactNode }) {
    return (
        <ErrorBoundary>
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        </ErrorBoundary>
    );
}

export function Providers({ children }: { children: ReactNode }) {
    return (
        <CriticalProvidersContent>
            <Suspense fallback={children}>
                <LazyPostFcpProvider>{children}</LazyPostFcpProvider>
            </Suspense>
        </CriticalProvidersContent>
    );
}