'use client';

import { type ReactNode } from 'react';
import { PerformanceProvider } from '@/lib/performance/PerformanceContext';
import { ThemeConfigProvider } from '@/contexts/ThemeConfigContext';
import { LoadingOverlayProvider } from '@/contexts/LoadingOverlayContext';
import { useNavigationTracking, useLongTaskObservability, useUnifiedWebVitals } from '@/lib/observability';

/**
 * Post-FCP Providers Component
 *
 * This component is lazy-loaded as a separate chunk and mounted after
 * First Contentful Paint. It contains non-critical contexts that don't
 * affect initial perceived performance:
 *
 * - PerformanceProvider (mode detection, quality management)
 * - ThemeConfigProvider (theme management)
 * - LoadingOverlayProvider (navigation loading UI)
 *
 * Observability hooks (web vitals, navigation, long tasks) are also
 * initialized here since they're post-critical-path.
 */
export function PostFcpProvidersContent({ children = null }: { children?: ReactNode }) {
    // Detailed observers are internally gated by observability env flags.
    useNavigationTracking();
    useLongTaskObservability();
    useUnifiedWebVitals();

    return (
        <PerformanceProvider>
            <ThemeConfigProvider>
                <LoadingOverlayProvider
                    enableOnInitialLoad={false}
                    enableOnNavigation={true}
                    minDisplayDuration={0}
                    defaultConfig={{
                        showBranding: true,
                        blurBackground: true,
                        fadeDuration: 320,
                        timeoutDuration: 30000,
                        respectReducedMotion: true,
                        delayThreshold: 0,
                    }}
                >
                    {children}
                </LoadingOverlayProvider>
            </ThemeConfigProvider>
        </PerformanceProvider>
    );
}
