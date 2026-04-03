'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { PerformanceProvider } from '@/lib/performance/PerformanceContext';
import { ThemeConfigProvider } from '@/contexts/ThemeConfigContext';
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
                            <LoadingOverlayProvider
                                enableOnInitialLoad={false}
                                enableOnNavigation={true}
                                minDisplayDuration={0}
                                defaultConfig={{
                                    animationVariant: 'orbit',
                                    progressStyle: 'circular',
                                    showBranding: true,
                                    blurBackground: true,
                                    fadeDuration: 320,
                                    timeoutDuration: 30000,
                                    respectReducedMotion: true,
                                    delayThreshold: 0,
                                    loadingText: 'Preparing your next experience',
                                    subText: 'Art Medical Center',
                                }}
                            >
                                {children}
                            </LoadingOverlayProvider>
                        </ThemeConfigProvider>
                    </LocaleProvider>
                </PerformanceProvider>
            </QueryClientProvider>
        </ErrorBoundary>
    );
}
