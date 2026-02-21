'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { ThemeConfigProvider } from '@/contexts/ThemeConfigContext';
import { FontSettingsProvider } from '@/contexts/FontSettingsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import '@/i18n'; // Initialize react-i18next for legacy components
import type { ReactNode } from 'react';

export function Providers({ children }: { children: ReactNode }) {
    return (
        <ErrorBoundary>
            <QueryClientProvider client={queryClient}>
                <ThemeConfigProvider>
                    <FontSettingsProvider>{children}</FontSettingsProvider>
                </ThemeConfigProvider>
            </QueryClientProvider>
        </ErrorBoundary>
    );
}
