'use client';

import { useEffect, type ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { PerformanceProvider } from '@/lib/performance/PerformanceContext';
import { ThemeConfigProvider } from '@/contexts/ThemeConfigContext';
import { LocaleProvider } from '@/contexts/LocaleContext';
import { LoadingOverlayProvider } from '@/contexts/LoadingOverlayContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import {
    useUnifiedWebVitals,
    useNavigationTracking,
    useLongTaskObservability,
    initializeObservability,
} from '@/lib/observability';

/**
 * Root provider component that wires all application contexts and observability.
 * This component is mounted once at the root of the app tree.
 */
function ProvidersContent({ children }: { children: ReactNode }) {
    // Initialize observability hooks
    useEffect(() => {
        initializeObservability();
    }, []);

    // Activate Web Vitals tracking
    useUnifiedWebVitals();

    // Track route changes and navigation
    useNavigationTracking();

    // Monitor long tasks (optional, configurable via env var)
    useLongTaskObservability();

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

export function Providers({ children }: { children: ReactNode }) {
    return <ProvidersContent>{children}</ProvidersContent>;
}
