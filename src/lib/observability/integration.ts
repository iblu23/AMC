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
import { startLongTaskObserver } from '@/lib/performance/longTaskObserver';

let fetchInstrumentationInstalled = false;
const RATE_LIMIT_TELEMETRY_WINDOW_MS = 60_000;
const RATE_LIMIT_TELEMETRY_MAX_EVENTS = 30;
const recent429Timestamps: number[] = [];
const FETCH_FAILURE_TELEMETRY_WINDOW_MS = 60_000;
const FETCH_FAILURE_TELEMETRY_MAX_EVENTS = 30;
const recentFetchFailureTimestamps: number[] = [];
const FETCH_BURST_TELEMETRY_WINDOW_MS = 15_000;
const FETCH_BURST_TELEMETRY_MAX_EVENTS = 20;
const FETCH_BURST_HYDRATION_WINDOW_MS = 8_000;
const FETCH_BURST_CONCURRENCY_THRESHOLD = 4;
const recentFetchBurstTimestamps: number[] = [];
const inFlightRequestsByPath = new Map<string, number>();

function prune429Window(now: number): void {
    const cutoff = now - RATE_LIMIT_TELEMETRY_WINDOW_MS;
    while (recent429Timestamps.length > 0 && recent429Timestamps[0] < cutoff) {
        recent429Timestamps.shift();
    }
}

function shouldEmit429Telemetry(now: number): boolean {
    prune429Window(now);
    if (recent429Timestamps.length >= RATE_LIMIT_TELEMETRY_MAX_EVENTS) {
        return false;
    }
    recent429Timestamps.push(now);
    return true;
}

function pruneWindow(timestamps: number[], now: number, windowMs: number): void {
    const cutoff = now - windowMs;
    while (timestamps.length > 0 && timestamps[0] < cutoff) {
        timestamps.shift();
    }
}

function shouldEmitFetchFailureTelemetry(now: number): boolean {
    pruneWindow(recentFetchFailureTimestamps, now, FETCH_FAILURE_TELEMETRY_WINDOW_MS);
    if (recentFetchFailureTimestamps.length >= FETCH_FAILURE_TELEMETRY_MAX_EVENTS) {
        return false;
    }
    recentFetchFailureTimestamps.push(now);
    return true;
}

function shouldEmitFetchBurstTelemetry(now: number): boolean {
    pruneWindow(recentFetchBurstTimestamps, now, FETCH_BURST_TELEMETRY_WINDOW_MS);
    if (recentFetchBurstTimestamps.length >= FETCH_BURST_TELEMETRY_MAX_EVENTS) {
        return false;
    }
    recentFetchBurstTimestamps.push(now);
    return true;
}

function detectMethod(input: RequestInfo | URL, init?: RequestInit): string {
    const methodFromInit = init?.method?.trim().toUpperCase();
    if (methodFromInit) return methodFromInit;
    if (typeof Request !== 'undefined' && input instanceof Request) {
        return input.method.toUpperCase();
    }
    return 'GET';
}

function isSameOriginRequest(input: RequestInfo | URL): boolean {
    if (typeof window === 'undefined') return false;
    try {
        const raw =
            typeof input === 'string'
                ? input
                : input instanceof Request
                  ? input.url
                  : input.toString();
        if (raw.startsWith('/')) return true;
        const u = new URL(raw, window.location.origin);
        return u.origin === window.location.origin;
    } catch {
        return false;
    }
}

function sanitizePathForTelemetry(input: RequestInfo | URL): string {
    try {
        const raw =
            typeof input === 'string'
                ? input
                : input instanceof Request
                  ? input.url
                  : input.toString();
        const path = raw.startsWith('/')
            ? raw
            : new URL(raw, window.location.origin).pathname;
        return path.split('?')[0] ?? '/';
    } catch {
        return '/';
    }
}

/**
 * Wrap `fetch` to emit sampled telemetry when the browser receives HTTP 429.
 * Safe fail-open; only runs when `NEXT_PUBLIC_OBS_ENABLED=1`.
 */
export function setupClientHttpSignals(): void {
    if (fetchInstrumentationInstalled || typeof window === 'undefined') return;
    if (process.env.NEXT_PUBLIC_OBS_ENABLED !== '1') return;

    fetchInstrumentationInstalled = true;
    const nativeFetch = window.fetch.bind(window);

    window.fetch = async function patchedFetch(
        input: RequestInfo | URL,
        init?: RequestInit
    ): Promise<Response> {
        const method = detectMethod(input, init);
        const sameOrigin = isSameOriginRequest(input);
        const pathPattern = sameOrigin ? sanitizePathForTelemetry(input) : '/';
        const now = Date.now();
        const navStart = performance.timeOrigin || now;
        const withinHydrationWindow = now - navStart <= FETCH_BURST_HYDRATION_WINDOW_MS;
        const trackBurst = sameOrigin && method === 'GET' && withinHydrationWindow;

        if (trackBurst) {
            const inFlight = inFlightRequestsByPath.get(pathPattern) ?? 0;
            const nextInFlight = inFlight + 1;
            inFlightRequestsByPath.set(pathPattern, nextInFlight);
            if (
                nextInFlight >= FETCH_BURST_CONCURRENCY_THRESHOLD &&
                shouldEmitFetchBurstTelemetry(now)
            ) {
                reportEvent(
                    'http_client_fetch_burst',
                    {
                        method,
                        pathPattern,
                        inFlightCount: nextInFlight,
                        sinceNavigationStartMs: Math.max(0, Math.round(now - navStart)),
                    },
                    { pathname: typeof window !== 'undefined' ? window.location.pathname : '/' }
                );
            }
        }

        try {
            const response = await nativeFetch(input, init);

            if (response.status === 429 && sameOrigin && shouldEmit429Telemetry(Date.now())) {
                const retryAfter = response.headers.get('retry-after') ?? '';
                reportEvent(
                    'http_client_rate_limited',
                    {
                        httpStatus: 429,
                        pathPattern,
                        retryAfterHeader: retryAfter.slice(0, 32),
                    },
                    { pathname: typeof window !== 'undefined' ? window.location.pathname : '/' }
                );
            }

            return response;
        } catch (error) {
            if (sameOrigin && shouldEmitFetchFailureTelemetry(Date.now())) {
                reportEvent(
                    'http_client_fetch_failed',
                    {
                        method,
                        pathPattern,
                        errorKind: error instanceof Error ? error.name : 'unknown',
                    },
                    { pathname: typeof window !== 'undefined' ? window.location.pathname : '/' }
                );
            }
            throw error;
        } finally {
            if (trackBurst) {
                const current = inFlightRequestsByPath.get(pathPattern) ?? 1;
                if (current <= 1) {
                    inFlightRequestsByPath.delete(pathPattern);
                } else {
                    inFlightRequestsByPath.set(pathPattern, current - 1);
                }
            }
        }
    };
}

let runtimeSignalsInstalled = false;

/** Adds lightweight hydration and UI-stall signals for browser parity analysis. */
export function setupClientRuntimeSignals(): void {
    if (runtimeSignalsInstalled || typeof window === 'undefined') return;
    if (process.env.NEXT_PUBLIC_OBS_ENABLED !== '1') return;
    runtimeSignalsInstalled = true;

    let hasReportedHydrationTiming = false;
    const reportHydrationTiming = () => {
        if (hasReportedHydrationTiming) return;
        hasReportedHydrationTiming = true;
        const navStart = performance.timeOrigin || Date.now();
        const now = Date.now();
        reportEvent('hydration_timing', {
            hydrationCompleteMs: Math.max(0, Math.round(now - navStart)),
            readyState: document.readyState,
        });
    };

    // Wait two frames so this marks post-commit + post-layout hydration completion.
    requestAnimationFrame(() => requestAnimationFrame(reportHydrationTiming));
    window.addEventListener('load', reportHydrationTiming, { once: true, passive: true });
    document.addEventListener(
        'visibilitychange',
        () => {
            if (document.visibilityState === 'hidden') {
                reportHydrationTiming();
            }
        },
        { once: true, passive: true }
    );

    const stopLongTaskObserver = startLongTaskObserver({
        flushIntervalMs: 15_000,
        onFlush: (summary) => {
            reportEvent('ui_stall_window', {
                longTaskCount: summary.count,
                longTaskTotalDurationMs: Math.round(summary.totalDurationMs),
                longTaskMaxDurationMs: Math.round(summary.maxDurationMs),
            });
        },
    });

    window.addEventListener(
        'pagehide',
        () => {
            stopLongTaskObserver();
        },
        { once: true, passive: true }
    );
}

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
