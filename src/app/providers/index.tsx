'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { PerformanceProvider } from '@/lib/performance/PerformanceContext';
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
                <PerformanceProvider>
                    <LocaleProvider>
                        <ThemeConfigProvider>
                            <FontSettingsProvider>
                                <LoadingOverlayProvider
                                    enableOnInitialLoad={false}
                                    enableOnNavigation={true}
                                    minDisplayDuration={0}
                                    defaultConfig={{
                                        animationVariant: 'minimal',
                                        progressStyle: 'circular',
                                        showBranding: true,
                                        blurBackground: false,
                                        fadeDuration: 180,
                                        timeoutDuration: 30000,
                                        respectReducedMotion: true,
                                        delayThreshold: 0,
                                        loadingText: 'Opening next page',
                                        subText: 'Art Medical Center',
                                    }}
                                >
                                    {children}
                                </LoadingOverlayProvider>
                            </FontSettingsProvider>
                        </ThemeConfigProvider>
                    </LocaleProvider>
                </PerformanceProvider>
            </QueryClientProvider>
        </ErrorBoundary>
    );
}
