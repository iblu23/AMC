'use client';

import { useEffect, useRef } from 'react';
import * as Sentry from '@sentry/nextjs';
import { reportWebVital } from '@/lib/observability';

interface WebVitalsMetric {
    name: 'LCP' | 'FID' | 'CLS' | 'FCP' | 'TTFB' | 'INP';
    value: number;
    rating: 'good' | 'needs-improvement' | 'poor';
    delta: number;
    /** Surface attribution for INP — derived from PerformanceEventTiming.target. */
    surface?: string;
}

type VitalsCallback = (metric: WebVitalsMetric) => void;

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
 * Lightweight Web Vitals observer using raw PerformanceObserver API.
 * Avoids importing the `web-vitals` library to reduce JS payload.
 */
function observeWebVitals(onMetric: VitalsCallback): () => void {
    if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') {
        return () => {};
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
                onMetric({
                    name: 'LCP',
                    value,
                    rating: getRating('LCP', value),
                    delta: value,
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
                    onMetric({
                        name: 'FCP',
                        value,
                        rating: getRating('FCP', value),
                        delta: value,
                    });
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

                const firstEntry = sessionEntries[0] as PerformanceEntry | undefined;
                const lastEntry = sessionEntries[sessionEntries.length - 1] as
                    | PerformanceEntry
                    | undefined;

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
            onMetric({
                name: 'CLS',
                value: clsValue,
                rating: getRating('CLS', clsValue),
                delta: clsValue,
            });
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

    // INP (Interaction to Next Paint)
    if (supported.includes('event')) {
        let inpValue = 0;
        let inpSurface: string | undefined;

        const resolveSurface = (target: EventTarget | null): string | undefined => {
            if (!(target instanceof Element)) return undefined;
            const host = target.closest('[data-surface]');
            return host?.getAttribute('data-surface') ?? undefined;
        };

        const inpObserver = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
                const duration = entry.duration;
                if (duration > inpValue) {
                    inpValue = duration;
                    // `target` is part of PerformanceEventTiming; may be null
                    // for cross-origin / detached targets.
                    const eventEntry = entry as PerformanceEventTiming;
                    inpSurface = resolveSurface(eventEntry.target ?? null);
                }
            }
        });
        inpObserver.observe({ type: 'event', buffered: true });

        const reportINP = () => {
            if (inpValue > 0) {
                onMetric({
                    name: 'INP',
                    value: inpValue,
                    rating: getRating('INP', inpValue),
                    delta: inpValue,
                    surface: inpSurface,
                });
            }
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

    // TTFB (Time to First Byte)
    if (supported.includes('navigation')) {
        const ttfbObserver = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
                const navEntry = entry as PerformanceNavigationTiming;
                const ttfb = navEntry.responseStart - navEntry.startTime;
                if (ttfb >= 0) {
                    onMetric({
                        name: 'TTFB',
                        value: ttfb,
                        rating: getRating('TTFB', ttfb),
                        delta: ttfb,
                    });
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
}

interface WebVitalsMonitorProps {
    /** Custom callback for each metric. Defaults to logging in dev. */
    onMetric?: VitalsCallback;
    /** Enable reporting to analytics endpoint */
    reportEndpoint?: string;
}

/** Derive geo region from locale for RUM segmentation */
function deriveGeoRegion(): string {
    const lang = document.documentElement.lang?.toLowerCase() || navigator.language.toLowerCase();
    const base = lang.split('-')[0];
    if (base === 'pl') return 'EU';
    if (base === 'de') return 'EU';
    const region = lang.split('-')[1]?.toUpperCase();
    if (region === 'US') return 'US';
    if (region === 'GB') return 'UK';
    return 'EU';
}

/** Derive device tier from viewport width */
function deriveDeviceType(): 'mobile' | 'tablet' | 'desktop' {
    const w = window.innerWidth;
    if (w < 768) return 'mobile';
    if (w < 1024) return 'tablet';
    return 'desktop';
}

/** Get effective connection type */
function getConnectionSpeed(): string {
    if ('connection' in navigator) {
        const conn = navigator.connection as { effectiveType?: string } | undefined;
        return conn?.effectiveType ?? 'unknown';
    }
    return 'unknown';
}

/**
 * Client component that observes Core Web Vitals (LCP, FCP, CLS, INP, TTFB)
 * using raw PerformanceObserver API. Zero external dependencies beyond Sentry.
 *
 * Sends geo-segmented metrics to Sentry for RUM dashboarding.
 * Reports metrics via unified observability reporter.
 */
export function WebVitalsMonitor({ onMetric, reportEndpoint }: WebVitalsMonitorProps) {
    const cleanupRef = useRef<(() => void) | null>(null);

    useEffect(() => {
        const geoRegion = deriveGeoRegion();
        const deviceType = deriveDeviceType();
        const connectionSpeed = getConnectionSpeed();
        const locale = document.documentElement.lang || navigator.language || 'unknown';
        const page = window.location.pathname;

        const handler: VitalsCallback = (metric) => {
            if (onMetric) {
                onMetric(metric);
            }

            // Report via unified observability system
            if (metric.name !== 'FID') {
                reportWebVital(metric.name, metric.value, metric.rating);
            }

            // Also send to Sentry for RUM dashboarding
            Sentry.setMeasurement(
                `web_vital.${metric.name}`,
                metric.value,
                metric.name === 'CLS' ? '' : 'millisecond'
            );
            Sentry.getCurrentScope().setContext('webVitals', {
                geoRegion,
                deviceType,
                connectionSpeed,
                locale,
                page,
                [`${metric.name}_rating`]: metric.rating,
                [`${metric.name}_value`]: metric.value,
                ...(metric.surface ? { [`${metric.name}_surface`]: metric.surface } : {}),
            });

            if (reportEndpoint) {
                const payload = JSON.stringify({
                    name: metric.name,
                    value: metric.value,
                    rating: metric.rating,
                    surface: metric.surface,
                    page,
                    geoRegion,
                    deviceType,
                    connectionSpeed,
                    locale,
                    timestamp: Date.now(),
                });

                if (navigator.sendBeacon) {
                    navigator.sendBeacon(reportEndpoint, payload);
                }
            }
        };

        cleanupRef.current = observeWebVitals(handler);

        return () => {
            cleanupRef.current?.();
        };
    }, [onMetric, reportEndpoint]);

    return null;
}
