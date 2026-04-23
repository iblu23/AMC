/**
 * Price List Web Vitals Instrumentation
 *
 * Tracks Core Web Vitals specific to the price list page:
 * - LCP (Largest Contentful Paint): First meaningful paint
 * - CLS (Cumulative Layout Shift): Visual stability
 * - INP (Interaction to Next Paint): Responsiveness
 * - TTFB (Time to First Byte): Server latency
 *
 * Performance targets:
 * - LCP: ≤ 1.8s (75th percentile)
 * - CLS: ≤ 0.05 (75th percentile)
 * - INP: ≤ 200ms (75th percentile)
 * - TTFB: ≤ 800ms (75th percentile)
 *
 * Sends metrics to:
 * 1. Sentry for error tracking
 * 2. Web Vitals reporting API (if available)
 * 3. Custom analytics (future)
 */

import { logger } from '@/lib/client-logger';
import { reportEvent } from '@/lib/observability';

type LargestContentfulPaintLike = PerformanceEntry & {
    renderTime?: number;
    loadTime?: number;
};

type LayoutShiftLike = PerformanceEntry & {
    value: number;
    hadRecentInput?: boolean;
};

type EventTimingLike = PerformanceEntry & {
    processingDuration?: number;
};

type WindowWithSentry = Window & {
    __SENTRY__?: unknown;
};

export interface PriceListMetrics {
    lcp?: number; // Largest Contentful Paint (ms)
    cls?: number; // Cumulative Layout Shift (score 0-1)
    inp?: number; // Interaction to Next Paint (ms)
    ttfb?: number; // Time to First Byte (ms)
    fcp?: number; // First Contentful Paint (ms)
    pageLoadTime?: number; // Total page load time (since navigation start)
    timestamp: number; // When metrics were recorded
}

const metrics: PriceListMetrics = {
    timestamp: Date.now(),
};

function disconnectObserverOnPageHide(observer: PerformanceObserver): void {
    window.addEventListener('pagehide', () => observer.disconnect(), { once: true });
}

/**
 * Initialize Web Vitals tracking for price list page
 * Uses PerformanceObserver API + web-vitals polyfill
 */
export function initializePriceListMetrics(): void {
    if (typeof window === 'undefined') return;

    try {
        // Track LCP (Largest Contentful Paint)
        trackLCP();
        // Track CLS (Cumulative Layout Shift)
        trackCLS();
        // Track INP (Interaction to Next Paint)
        trackINP();
        // Track TTFB (Time to First Byte)
        trackTTFB();
        // Track FCP (First Contentful Paint)
        trackFCP();
        // Track overall page load time
        trackPageLoadTime();

        logger.info('✓ Price list Web Vitals tracking initialized', {
            trackedMetrics: ['LCP', 'CLS', 'INP', 'TTFB', 'FCP'],
        });
    } catch (error) {
        logger.warn('Failed to initialize Web Vitals tracking', { error });
    }
}

/**
 * Track Largest Contentful Paint (LCP)
 * First good LCP candidate, or latest entry if observer ends
 */
function trackLCP(): void {
    const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        // Keep only the latest entry (LCP updates as new content paints)
        const lastEntry = entries[entries.length - 1];
        const lcpEntry = lastEntry as LargestContentfulPaintLike;
        const lcpValue = lcpEntry.renderTime ?? lcpEntry.loadTime;
        if (typeof lcpValue === 'number') {
            metrics.lcp = Math.round(lcpValue);
        }
    });

    const observeOptions = { entryTypes: ['largest-contentful-paint'] };
    try {
        observer.observe({ ...observeOptions, buffered: true });

        // Disconnect on page hide to preserve the final LCP value.
        const hideHandler = () => {
            observer.disconnect();
        };
        window.addEventListener('pagehide', hideHandler, { once: true });
    } catch (e) {
        // Fallback to unbuffered if buffered is not supported
        try {
            observer.observe(observeOptions);

            // Disconnect on page hide to preserve the final LCP value.
            const hideHandler = () => {
                observer.disconnect();
            };
            window.addEventListener('pagehide', hideHandler, { once: true });
        } catch (e2) {
            console.warn('[Perf] Failed to observe LCP:', e2);
        }
    }
}

/**
 * Track Cumulative Layout Shift (CLS)
 * Sum of layout shifts (excluding user input-induced shifts)
 */
function trackCLS(): void {
    let clsValue = 0;
    const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
            const clsEntry = entry as LayoutShiftLike;
            if (
                Object.prototype.hasOwnProperty.call(clsEntry, 'hadRecentInput') &&
                !clsEntry.hadRecentInput
            ) {
                clsValue += clsEntry.value;
                metrics.cls = Math.round(clsValue * 10000) / 10000; // Round to 4 decimals
            }
        }
    });

    try {
        observer.observe({ entryTypes: ['layout-shift'], buffered: true });
        disconnectObserverOnPageHide(observer);
    } catch (error) {
        logger.debug('CLS tracking unavailable', { error });
    }
}

/**
 * Track Interaction to Next Paint (INP)
 * Max of all interaction processing times
 */
function trackINP(): void {
    const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
            // entry.processingDuration is the time spent processing the interaction
            const inpEntry = entry as EventTimingLike;
            const interactionTime = Math.round(inpEntry.processingDuration || 0);
            if (!metrics.inp || interactionTime > metrics.inp) {
                metrics.inp = interactionTime;
            }
        }
    });

    try {
        observer.observe({ entryTypes: ['event'], buffered: true });
        disconnectObserverOnPageHide(observer);
    } catch (error) {
        logger.debug('INP tracking unavailable', { error });
    }
}

/**
 * Track Time to First Byte (TTFB)
 * Time from request start to receiving first byte of response
 */
function trackTTFB(): void {
    try {
        const navigationTiming = performance.getEntriesByType(
            'navigation'
        )[0] as PerformanceNavigationTiming;
        if (navigationTiming && navigationTiming.responseStart && navigationTiming.requestStart) {
            metrics.ttfb = Math.round(
                navigationTiming.responseStart - navigationTiming.requestStart
            );
        }
    } catch (error) {
        logger.debug('TTFB tracking failed', { error });
    }
}

/**
 * Track First Contentful Paint (FCP)
 * Time when first content (text, image, etc.) is painted
 */
function trackFCP(): void {
    const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const fcp = entries.find((entry) => entry.name === 'first-contentful-paint');
        if (fcp && fcp.startTime) {
            metrics.fcp = Math.round(fcp.startTime);
        }
    });

    // Check if buffered option is supported (it may not be in all browsers)
    const fcpObserveOptions = { entryTypes: ['paint'] };
    try {
        observer.observe({ ...fcpObserveOptions, buffered: true });
        disconnectObserverOnPageHide(observer);
    } catch (error) {
        // Fallback to unbuffered if buffered is not supported
        try {
            observer.observe(fcpObserveOptions);
            disconnectObserverOnPageHide(observer);
        } catch (e2) {
            logger.debug('FCP tracking unavailable', { error: e2 });
        }
    }
}

/**
 * Track total page load time
 * From navigation start to when page is interactive
 */
function trackPageLoadTime(): void {
    try {
        const navigationTiming = performance.getEntriesByType(
            'navigation'
        )[0] as PerformanceNavigationTiming;
        if (navigationTiming) {
            // Use loadEventEnd if available (page fully loaded) or loadEventStart as fallback
            const loadEnd = navigationTiming.loadEventEnd || navigationTiming.loadEventStart;
            if (loadEnd && navigationTiming.fetchStart) {
                metrics.pageLoadTime = Math.round(loadEnd - navigationTiming.fetchStart);
            }
        }
    } catch (error) {
        logger.debug('Page load time tracking failed', { error });
    }
}

/**
 * Get current metrics (use before navigation/unload to capture final values)
 */
export function getPriceListMetrics(): PriceListMetrics {
    // Update page load time on every call (in case it's still loading)
    trackPageLoadTime();
    return { ...metrics };
}

/**
 * Report metrics to backend or analytics service
 * Call on page unload or when routing changes.
 *
 * Phase 5 observability: also emits a `cennik.web-vitals` unified event
 * through the observability reporter so the same metrics stream lands in
 * the same pipeline as server-side `metric=cennik.tier` events.
 */
export async function reportPriceListMetrics(): Promise<void> {
    try {
        const finalMetrics = getPriceListMetrics();

        // Log to Sentry if available
        if (typeof window !== 'undefined' && (window as WindowWithSentry).__SENTRY__) {
            logger.info('📊 Price list Web Vitals report', {
                lcp: finalMetrics.lcp,
                cls: finalMetrics.cls,
                inp: finalMetrics.inp,
                ttfb: finalMetrics.ttfb,
                fcp: finalMetrics.fcp,
                pageLoadTime: finalMetrics.pageLoadTime,
            });
        }

        // Forward through the unified telemetry reporter so the RUM
        // dashboard shares a single schema with server-side emissions.
        try {
            reportEvent('cennik.web-vitals', {
                metric: 'cennik.web-vitals',
                lcp: typeof finalMetrics.lcp === 'number' ? finalMetrics.lcp : null,
                cls: typeof finalMetrics.cls === 'number' ? finalMetrics.cls : null,
                inp: typeof finalMetrics.inp === 'number' ? finalMetrics.inp : null,
                ttfb: typeof finalMetrics.ttfb === 'number' ? finalMetrics.ttfb : null,
                fcp: typeof finalMetrics.fcp === 'number' ? finalMetrics.fcp : null,
                pageLoadTime:
                    typeof finalMetrics.pageLoadTime === 'number'
                        ? finalMetrics.pageLoadTime
                        : null,
            });
        } catch (reportError) {
            logger.debug('reportEvent emission failed (non-fatal)', {
                error: reportError,
            });
        }
    } catch (error) {
        logger.warn('Failed to report price list metrics', { error });
    }
}

/**
 * Check if metrics meet performance targets
 * Returns { passed: boolean, violations: string[] }
 */
export function checkPriceListPerformanceTargets(currentMetrics: PriceListMetrics = metrics): {
    passed: boolean;
    violations: string[];
} {
    const violations: string[] = [];
    const targets = {
        lcp: 1800, // 1.8s
        cls: 0.05, // 0.05 score
        inp: 200, // 200ms
        ttfb: 800, // 800ms
        fcp: 1000, // 1s
    };

    if (currentMetrics.lcp && currentMetrics.lcp > targets.lcp) {
        violations.push(`LCP ${currentMetrics.lcp}ms > target ${targets.lcp}ms`);
    }
    if (currentMetrics.cls && currentMetrics.cls > targets.cls) {
        violations.push(`CLS ${currentMetrics.cls} > target ${targets.cls}`);
    }
    if (currentMetrics.inp && currentMetrics.inp > targets.inp) {
        violations.push(`INP ${currentMetrics.inp}ms > target ${targets.inp}ms`);
    }
    if (currentMetrics.ttfb && currentMetrics.ttfb > targets.ttfb) {
        violations.push(`TTFB ${currentMetrics.ttfb}ms > target ${targets.ttfb}ms`);
    }
    if (currentMetrics.fcp && currentMetrics.fcp > targets.fcp) {
        violations.push(`FCP ${currentMetrics.fcp}ms > target ${targets.fcp}ms`);
    }

    return {
        passed: violations.length === 0,
        violations,
    };
}

export default initializePriceListMetrics;
