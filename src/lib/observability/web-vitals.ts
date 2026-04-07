/**
 * Unified Web Vitals Hook
 *
 * Integrates with the reporter to emit Web Vitals events with trace correlation.
 * Reuses the lightweight PerformanceObserver pattern from the existing monitor.
 */

'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { reportWebVital } from './reporter';

const THRESHOLDS: Record<string, { good: number; poor: number }> = {
    LCP: { good: 2500, poor: 4000 },
    FID: { good: 100, poor: 300 },
    CLS: { good: 0.1, poor: 0.25 },
    FCP: { good: 1800, poor: 3000 },
    TTFB: { good: 800, poor: 1800 },
    INP: { good: 200, poor: 500 },
};

function getRating(name: string, value: number): 'good' | 'needs-improvement' | 'poor' {
    const threshold = THRESHOLDS[name];
    if (!threshold) return 'good';
    if (value <= threshold.good) return 'good';
    if (value <= threshold.poor) return 'needs-improvement';
    return 'poor';
}

/**
 * Hook that observes and reports Web Vitals via the unified reporter.
 * Call once in a root layout or app shell.
 */
export function useUnifiedWebVitals() {
    const pathname = usePathname();

    useEffect(() => {
        if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') {
            return;
        }

        const cleanups: (() => void)[] = [];
        const supported = PerformanceObserver.supportedEntryTypes ?? [];

        // LCP
        if (supported.includes('largest-contentful-paint')) {
            let lastLCP: PerformanceEntry | null = null;

            const lcpObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                lastLCP = entries[entries.length - 1] ?? null;
            });
            lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });

            const reportLCP = () => {
                if (lastLCP) {
                    const value = lastLCP.startTime;
                    const rating = getRating('LCP', value);
                    reportWebVital('LCP', value, rating);
                }
                lcpObserver.disconnect();
            };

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

            cleanups.push(() => {
                lcpObserver.disconnect();
                document.removeEventListener('visibilitychange', onVisChange);
            });
        }

        // FCP
        if (supported.includes('paint')) {
            const fcpObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (entry.name === 'first-contentful-paint') {
                        const value = entry.startTime;
                        const rating = getRating('FCP', value);
                        reportWebVital('FCP', value, rating);
                        fcpObserver.disconnect();
                        break;
                    }
                }
            });
            fcpObserver.observe({ type: 'paint', buffered: true });
            cleanups.push(() => fcpObserver.disconnect());
        }

        // CLS
        if (supported.includes('layout-shift')) {
            let clsValue = 0;
            let sessionValue = 0;
            let sessionEntries: PerformanceEntry[] = [];

            const clsObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    const e = entry as PerformanceEntry & {
                        hadRecentInput: boolean;
                        value: number;
                    };
                    if (e.hadRecentInput) continue;

                    const firstEntry = sessionEntries[0];
                    const lastEntry = sessionEntries[sessionEntries.length - 1];

                    if (
                        sessionValue &&
                        firstEntry &&
                        lastEntry &&
                        entry.startTime - lastEntry.startTime < 1000 &&
                        entry.startTime - firstEntry.startTime < 5000
                    ) {
                        sessionValue += e.value;
                        sessionEntries.push(entry);
                    } else {
                        sessionValue = e.value;
                        sessionEntries = [entry];
                    }

                    if (sessionValue > clsValue) {
                        clsValue = sessionValue;
                    }
                }
            });
            clsObserver.observe({ type: 'layout-shift', buffered: true });

            const reportCLS = () => {
                const rating = getRating('CLS', clsValue);
                reportWebVital('CLS', clsValue, rating);
                clsObserver.disconnect();
            };

            document.addEventListener(
                'visibilitychange',
                () => {
                    if (document.visibilityState === 'hidden') reportCLS();
                },
                { once: true }
            );

            cleanups.push(() => clsObserver.disconnect());
        }

        // INP
        if (supported.includes('event')) {
            let inpValue = 0;

            const inpObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    const duration = entry.duration;
                    if (duration > inpValue) {
                        inpValue = duration;
                    }
                }
            });
            inpObserver.observe({ type: 'event', buffered: true });

            const reportINP = () => {
                const rating = getRating('INP', inpValue);
                reportWebVital('INP', inpValue, rating);
                inpObserver.disconnect();
            };

            document.addEventListener(
                'visibilitychange',
                () => {
                    if (document.visibilityState === 'hidden') reportINP();
                },
                { once: true }
            );

            cleanups.push(() => inpObserver.disconnect());
        }

        // TTFB
        if (supported.includes('navigation')) {
            const ttfbObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    const navEntry = entry as PerformanceNavigationTiming;
                    const ttfb = navEntry.responseStart - navEntry.startTime;
                    if (ttfb >= 0) {
                        const rating = getRating('TTFB', ttfb);
                        reportWebVital('TTFB', ttfb, rating);
                    }
                    ttfbObserver.disconnect();
                }
            });
            ttfbObserver.observe({ type: 'navigation', buffered: true });
            cleanups.push(() => ttfbObserver.disconnect());
        }

        return () => {
            for (const cleanup of cleanups) cleanup();
        };
    }, [pathname]);
}
