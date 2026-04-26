'use client';

import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { ErrorBoundary } from '@/components/ErrorBoundary';

/**
 * Admin-only provider boundary.
 *
 * Keep this separate from src/app/providers so admin/client session modules
 * never share a top-level client entrypoint with marketing routes.
 */
export function AdminProviders({ children }: { children: ReactNode }) {
    return (
        <ErrorBoundary>
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        </ErrorBoundary>
    );
}
