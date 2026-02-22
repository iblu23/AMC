'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { queryClient } from '@/lib/queryClient';
import { ThemeConfigProvider } from '@/contexts/ThemeConfigContext';
import { FontSettingsProvider } from '@/contexts/FontSettingsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import type { ReactNode } from 'react';

export function Providers({ children }: { children: ReactNode }) {
    return (
        <ErrorBoundary>
            <HelmetProvider>
                <QueryClientProvider client={queryClient}>
                    <ThemeConfigProvider>
                        <FontSettingsProvider>{children}</FontSettingsProvider>
                    </ThemeConfigProvider>
                </QueryClientProvider>
            </HelmetProvider>
        </ErrorBoundary>
    );
}
