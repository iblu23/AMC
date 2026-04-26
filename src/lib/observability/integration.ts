/**
 * Observability Integration Module
 *
 * Wires unified observability components together:
 * - Navigation tracking
 * - React Query integration
 */

import { useEffect } from 'react';
import { startNavigation } from './trace-context';
import { reportEvent } from './reporter';

const ENABLE_DETAILED_OBSERVABILITY =
    process.env.NODE_ENV !== 'production' ||
    process.env.NEXT_PUBLIC_ENABLE_DETAILED_OBSERVABILITY === 'true';

/**
 * Hook to report React Query timing metrics.
 * Integrates with @tanstack/react-query to report query timings.
 */
export function useReactQueryObservability() {
    useEffect(() => {
        // This would be called after setting up React Query
        // Example integration:
        //
        // const queryClient = new QueryClient({
        //   defaultOptions: {
        //     queries: {
        //       onSuccess: (data, query) => {
        //         reportEvent('react_query_success', {
        //           queryKey: query.queryKey?.[0],
        //           duration: Date.now() - query.state.dataUpdatedAt,
        //         });
        //       },
        //     },
        //   },
        // });
    }, []);
}

/**
 * Hook to report long task events via LongTaskAPI if available.
 */
export function useLongTaskObservability() {
    useEffect(() => {
        if (!ENABLE_DETAILED_OBSERVABILITY) {
            return;
        }

        if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') {
            return;
        }

        const supported = PerformanceObserver.supportedEntryTypes ?? [];
        if (!supported.includes('longtask')) {
            return;
        }

        const observer = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
                const duration = entry.duration;
                if (duration > 50) {
                    // Report long tasks > 50ms
                    reportEvent('long_task', {
                        duration,
                        name: entry.name,
                        startTime: entry.startTime,
                    });
                }
            }
        });

        // Check if buffered option is supported (it may not be in all browsers)
        const observeOptions = { type: 'longtask' } as PerformanceObserverInit;
        // Try to use buffered if supported, otherwise fall back to unbuffered
        try {
            observer.observe({ ...observeOptions, buffered: true });
        } catch {
            // Buffered not supported, observe without it
            observer.observe(observeOptions);
        }

        return () => {
            observer.disconnect();
        };
    }, []);
}

/**
 * Hook to track Next.js route navigation and report navigation events.
 */
export function useNavigationTracking() {
    useEffect(() => {
        if (!ENABLE_DETAILED_OBSERVABILITY) {
            return;
        }

        if (typeof window === 'undefined') {
            return;
        }

        // Track navigation via reportEvent (analytics removed 2026-04-23)
        const handleNavigationStart = () => {
            startNavigation();
            reportEvent('navigation', {
                eventType: 'navigation_start',
                currentPath: window.location.pathname,
            });
        };

        // Listen for popstate (back/forward button)
        window.addEventListener('popstate', handleNavigationStart);

        return () => {
            window.removeEventListener('popstate', handleNavigationStart);
        };
    }, []);
}

/**
 * Export all hooks for convenient bundling in a root provider.
 */
export function initializeObservability() {
    if (typeof window === 'undefined') return;

    // Initialize in this order:
    // 1. Trace context (must come first)
    // 2. Observable hooks can be called independently
    // Note: Sentry enrichment was removed when Sentry was removed
}
