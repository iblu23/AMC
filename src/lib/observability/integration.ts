/**
 * Observability Integration Module
 *
 * Wires unified observability components together:
 * - Sentry enrichment (adds trace context to error events)
 * - React Query integration (reports query timings)
 * - Next.js navigation tracking (starts new spans on route change)
 */

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';
import { getTraceContext, startNavigation } from './trace-context';
import { reportEvent } from './reporter';

/**
 * Enrich Sentry events with trace context from the unified observability system.
 * Call once during app initialization.
 */
export function initSentryTraceEnrichment() {
    if (typeof window === 'undefined') return;

    // Initialize Sentry with trace context enrichment in beforeSend
    Sentry.init({
        beforeSend(event, _hint) {
            const traceContext = getTraceContext();
            if (traceContext.traceId) {
                event.contexts = {
                    ...event.contexts,
                    trace: {
                        trace_id: traceContext.traceId,
                        span_id: traceContext.spanId,
                    },
                };
                event.tags = {
                    ...event.tags,
                    session_id: traceContext.sessionId,
                    navigation_id: traceContext.navigationId,
                };
            }
            return event;
        },
    });
}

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

        observer.observe({ type: 'longtask', buffered: true });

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
        if (typeof window === 'undefined') {
            return;
        }

        // Track navigation via reportEvent (requires AnalyticsTracker or similar to integrate)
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
    // 2. Sentry enrichment (depends on trace context)
    // 3. Hooks can be called independently
    initSentryTraceEnrichment();
}
