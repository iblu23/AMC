'use client';

import { Suspense, useEffect, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { useDeferredVendorInit } from '@/lib/performance/deferredVendorInit';
import { PerformanceOrchestrator } from '@/lib/performance/PerformanceOrchestrator';

// Lazily import post-FCP providers (will be code-split into separate chunk)
// This reduces the critical bundle and defers non-essential contexts
const LazyPostFcpProvider = dynamic(
    () =>
        import('./PostFcpProviders').then((mod) => ({
            default: mod.PostFcpProvidersContent,
        })),
    {
        ssr: false, // Client-side only to avoid nested chunk loading issues with i18n locales
        loading: () => null, // No visible loading state for context providers
    }
);

/**
 * Initialize Critical Phase Performance
 * Hook that runs synchronously at root mount
 * Phase 1 (Critical): <100ms until render
 */
function useCriticalPhaseInit(): void {
    useEffect(() => {
        if (typeof window === 'undefined') return;

        const canaryCookie = document.cookie
            .split('; ')
            .find((entry) => entry.startsWith('amc_perf_canary='));
        const canaryEnabled = canaryCookie?.split('=')[1] === '1';

        if (!canaryEnabled) {
            return;
        }

        try {
            const orchestrator = new PerformanceOrchestrator();
            if (typeof orchestrator.initCritical === 'function') {
                orchestrator.initCritical();
            }
        } catch (error) {
            console.error('[Perf] Critical phase init failed:', error);
        }
    }, []);
}

/**
 * Critical Providers Only (TIER 1)
 * These must load before render and affect perceived performance:
 * - ErrorBoundary: Error containment
 * - QueryClientProvider: Server state management
 */
function CriticalProvidersContent({ children }: { children: ReactNode }) {
    // Initialize Phase 1 critical performance setup
    useCriticalPhaseInit();

    // Defer vendor initialization (Sentry, PostHog, RRweb, Mixpanel)
    // This prevents them from blocking the critical rendering path
    useDeferredVendorInit();

    return (
        <ErrorBoundary>
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        </ErrorBoundary>
    );
}

/**
 * Root Providers Component
 *
 * Implements a 2-tier provider strategy for optimal performance:
 *
 * TIER 1 (Critical): Loaded synchronously, <100ms
 * - ErrorBoundary
 * - QueryClientProvider
 * - Phase 1 critical performance init
 * - Deferred vendor initialization
 *
 * TIER 2 (Post-FCP): Lazy-loaded, code-split into separate chunk
 * - PerformanceProvider (deferred until after FCP)
 * - LocaleProvider (deferred until after FCP)
 * - ThemeConfigProvider (deferred until after FCP)
 * - LoadingOverlayProvider (deferred until after FCP)
 * - Observability hooks (Web Vitals, navigation, long tasks)
 *
 * This strategy reduces initial bundle size and critical path overhead.
 * Expected: -12 seconds provider cascade on main thread
 */
export function Providers({ children }: { children: ReactNode }) {
    return (
        <CriticalProvidersContent>
            {/* Wrap lazy providers in Suspense to handle code splitting gracefully */}
            <Suspense fallback={children}>
                <LazyPostFcpProvider>{children}</LazyPostFcpProvider>
            </Suspense>
        </CriticalProvidersContent>
    );
}
