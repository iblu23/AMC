'use client';

import { useEffect, useState } from 'react';
import { logger } from '@/lib/client-logger';
import {
    initializePriceListMetrics,
    getPriceListMetrics,
    reportPriceListMetrics,
    checkPriceListPerformanceTargets,
    type PriceListMetrics,
} from '@/lib/performance/priceListMetrics';
import { startPriceListCriticalPathAnalysis } from '@/lib/performance/priceListCriticalPath';

/**
 * PriceListWebVitals Component
 *
 * Non-intrusive Web Vitals monitoring for the price list page.
 * Invisible during normal operation; only logs metrics on unload or navigation.
 *
 * Usage:
 * <Suspense fallback={null}>
 *   <PriceListWebVitals />
 * </Suspense>
 *
 * Benefits:
 * - Zero runtime overhead (no visible UI unless in debug mode)
 * - Automatic metrics collection and reporting
 * - Performance target validation
 * - Development-friendly logging
 */
export function PriceListWebVitals() {
    const [isDebugMode] = useState(() => {
        if (typeof window === 'undefined') return false;
        // Check URL param or localStorage flag
        const url = new URL(window.location.href);
        return url.searchParams.has('vitals-debug') || localStorage.getItem('vitals-debug') === '1';
    });
    const [shouldCollectDetailedMetrics] = useState(() => {
        if (typeof window === 'undefined') return false;
        const url = new URL(window.location.href);
        if (url.searchParams.has('vitals-debug') || localStorage.getItem('vitals-debug') === '1') {
            return true;
        }
        return Math.random() < 0.1;
    });

    // Initialize vitals and critical render path observers.
    useEffect(() => {
        if (!shouldCollectDetailedMetrics) {
            return;
        }

        initializePriceListMetrics();
        const stopCriticalPathAnalysis = startPriceListCriticalPathAnalysis();
        return () => {
            stopCriticalPathAnalysis();
        };
    }, [shouldCollectDetailedMetrics]);

    // Report metrics when the document is hidden or unloaded.
    useEffect(() => {
        if (!shouldCollectDetailedMetrics) {
            return;
        }

        let hasReported = false;

        const handleUnload = () => {
            if (hasReported) {
                return;
            }

            hasReported = true;
            reportPriceListMetrics().catch((error) => {
                logger.warn('Failed to report metrics on unload', { error });
            });
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                handleUnload();
            }
        };

        window.addEventListener('pagehide', handleUnload);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => {
            window.removeEventListener('pagehide', handleUnload);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [shouldCollectDetailedMetrics]);

    // Periodic metrics snapshot (every 10 seconds for monitoring)
    useEffect(() => {
        if (!shouldCollectDetailedMetrics) {
            return;
        }

        const interval = setInterval(() => {
            const metrics = getPriceListMetrics();
            (
                window as Window & { __PRICE_LIST_METRICS__?: PriceListMetrics }
            ).__PRICE_LIST_METRICS__ = metrics;

            if (isDebugMode) {
                const targets = checkPriceListPerformanceTargets(metrics);
                console.log('Price List Web Vitals (periodic snapshot)', {
                    metrics,
                    performanceTargets: targets,
                });
            }
        }, 10000);

        return () => clearInterval(interval);
    }, [isDebugMode, shouldCollectDetailedMetrics]);

    // Silent component (no visible output)
    return null;
}

export default PriceListWebVitals;
