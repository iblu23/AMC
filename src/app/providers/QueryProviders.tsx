'use client';

import { type ReactNode } from 'react';
import {
    HydrationBoundary,
    QueryClientProvider,
    type DehydratedState,
} from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';

export function QueryProviders({
    children,
    dehydratedState,
}: {
    children: ReactNode;
    dehydratedState?: DehydratedState;
}) {
    return (
        <QueryClientProvider client={queryClient}>
            <HydrationBoundary state={dehydratedState}>{children}</HydrationBoundary>
        </QueryClientProvider>
    );
}
