/**
 * Performance Measure Hook — LCP-aware loading triggers
 *
 * Provides LCP timing information to coordinate deferred loading
 * of heavy components like Three.js backgrounds.
 *
 * @see AMC 21-System Mesh — System 10 (CWV Optimizer)
 */

import { useEffect, useState, useRef } from 'react';

interface LCPData {
    element?: Element;
    url?: string;
    loadTime: number;
    renderTime: number;
    size: number;
    id?: string;
}

interface PerformanceMeasure {
    lcp: LCPData | null;
    fcp: number | null;
    ttfb: number | null;
    isLcpResolved: boolean;
}

export function usePerformanceMeasure(): PerformanceMeasure {
    const [lcp, setLcp] = useState<LCPData | null>(null);
    const [fcp, setFcp] = useState<number | null>(null);
    const [ttfb, setTtfb] = useState<number | null>(null);

    useEffect(() => {
        if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') {
            return;
        }

        const supported = PerformanceObserver.supportedEntryTypes ?? [];
        const cleanups: (() => void)[] = [];

        // LCP observation
        if (supported.includes('largest-contentful-paint')) {
            let lastLCP: PerformanceEntry | null = null;

            const lcpObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                lastLCP = entries[entries.length - 1] ?? null;
            });

            try {
                lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
            } catch {
                lcpObserver.observe({ type: 'largest-contentful-paint' });
            }

            const reportLCP = () => {
                if (lastLCP) {
                    const entry = lastLCP as PerformanceEntry & {
                        element?: Element;
                        url?: string;
                        renderTime?: number;
                        loadTime?: number;
                        size?: number;
                        id?: string;
                    };

                    setLcp({
                        element: entry.element,
                        url: entry.url,
                        loadTime: entry.loadTime ?? entry.startTime,
                        renderTime: entry.renderTime ?? entry.startTime,
                        size: entry.size ?? 0,
                        id: entry.id,
                    });
                }
                lcpObserver.disconnect();
            };

            // Report on first interaction or visibility change
            const reportOnce = () => {
                reportLCP();
                document.removeEventListener('visibilitychange', onVisChange);
                ['keydown', 'click', 'pointerdown'].forEach((e) =>
                    document.removeEventListener(e, reportOnce)
                );
            };

            const onVisChange = () => {
                if (document.visibilityState === 'hidden') reportOnce();
            };

            document.addEventListener('visibilitychange', onVisChange, { once: false });
            ['keydown', 'click', 'pointerdown'].forEach((e) =>
                document.addEventListener(e, reportOnce, { once: true, capture: true })
            );

            // Timeout fallback at 3s (LCP should be resolved by now on fast connections)
            const timeoutId = window.setTimeout(reportOnce, 3000);

            cleanups.push(() => {
                lcpObserver.disconnect();
                document.removeEventListener('visibilitychange', onVisChange);
                window.clearTimeout(timeoutId);
            });
        }

        // FCP observation
        if (supported.includes('paint')) {
            const fcpObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (entry.name === 'first-contentful-paint') {
                        setFcp(entry.startTime);
                        fcpObserver.disconnect();
                        break;
                    }
                }
            });

            try {
                fcpObserver.observe({ type: 'paint', buffered: true });
            } catch {
                fcpObserver.observe({ type: 'paint' });
            }

            cleanups.push(() => fcpObserver.disconnect());
        }

        // TTFB from navigation timing
        if (supported.includes('navigation')) {
            const navObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    const navEntry = entry as PerformanceNavigationTiming;
                    const ttfb = navEntry.responseStart - navEntry.startTime;
                    if (ttfb >= 0) {
                        setTtfb(ttfb);
                    }
                    navObserver.disconnect();
                }
            });

            try {
                navObserver.observe({ type: 'navigation', buffered: true });
            } catch {
                navObserver.observe({ type: 'navigation' });
            }

            cleanups.push(() => navObserver.disconnect());
        }

        return () => {
            cleanups.forEach((cleanup) => cleanup());
        };
    }, []);

    const isLcpResolved = lcp !== null;

    return {
        lcp,
        fcp,
        ttfb,
        isLcpResolved,
    };
}

/**
 * Hook to trigger actions after LCP is resolved
 */
export function useAfterLCP(callback: () => void, deps: unknown[] = []): void {
    const { isLcpResolved } = usePerformanceMeasure();
    const hasTriggered = useRef(false);

    useEffect(() => {
        if (isLcpResolved && !hasTriggered.current) {
            hasTriggered.current = true;
            callback();
        }
        // eslint-disable-next-line
    }, [isLcpResolved, callback, ...deps]);
}
