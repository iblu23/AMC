'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { ThemeConfigProvider } from '@/contexts/ThemeConfigContext';
import { FontSettingsProvider } from '@/contexts/FontSettingsContext';
import { LocaleProvider } from '@/contexts/LocaleContext';
import { LoadingOverlayProvider } from '@/contexts/LoadingOverlayContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import type { ReactNode } from 'react';

export function Providers({ children }: { children: ReactNode }) {
    return (
        <ErrorBoundary>
            <QueryClientProvider client={queryClient}>
                <LocaleProvider>
                    <ThemeConfigProvider>
                        <FontSettingsProvider>
                            <LoadingOverlayProvider
                                enableOnInitialLoad={true}
                                enableOnNavigation={true}
                                minDisplayDuration={1200}
                                defaultConfig={{
                                    animationVariant: 'ripple',
                                    progressStyle: 'circular',
                                    showBranding: true,
                                    blurBackground: true,
                                    fadeDuration: 500,
                                    timeoutDuration: 30000,
                                    respectReducedMotion: true,
                                    delayThreshold: 500,
                                }}
                            >
                                {children}
                            </LoadingOverlayProvider>
                        </FontSettingsProvider>
                    </ThemeConfigProvider>
                </LocaleProvider>
            </QueryClientProvider>
        </ErrorBoundary>
    );
}
