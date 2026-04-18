'use client';

import { useEffect, useState, useCallback } from 'react';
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

    // Initialize vitals and critical render path observers.
    useEffect(() => {
        initializePriceListMetrics();
        const stopCriticalPathAnalysis = startPriceListCriticalPathAnalysis();
        return () => {
            stopCriticalPathAnalysis();
        };
    }, []);

    // Report metrics when the document is hidden or unloaded.
    useEffect(() => {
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
    }, []);

    // Periodic metrics snapshot (every 10 seconds for monitoring)
    useEffect(() => {
        const interval = setInterval(() => {
            const metrics = getPriceListMetrics();
            (
                window as Window & { __PRICE_LIST_METRICS__?: PriceListMetrics }
            ).__PRICE_LIST_METRICS__ = metrics;

            if (isDebugMode) {
                const targets = checkPriceListPerformanceTargets(metrics);
                console.log('📊 Price List Web Vitals (periodic snapshot)', {
                    metrics,
                    performanceTargets: targets,
                });
            }
        }, 10000);

        return () => clearInterval(interval);
    }, [isDebugMode]);

    // Silent component (no visible output)
    return null;
}

/**
 * Debug Portal for Web Vitals (development only)
 * Shows metrics overlay when ?vitals-debug URL param is present
 */
export function PriceListWebVitalsDebugPortal() {
    const [metrics, setMetrics] = useState<PriceListMetrics | null>(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const url = new URL(window.location.href);
        setIsVisible(url.searchParams.has('vitals-debug'));
    }, []);

    const updateMetrics = useCallback(() => {
        const currentMetrics = getPriceListMetrics();
        setMetrics(currentMetrics);
    }, []);

    useEffect(() => {
        if (!isVisible) return;
        // Update every 500ms when visible
        const interval = setInterval(updateMetrics, 500);
        updateMetrics(); // Initial update
        return () => clearInterval(interval);
    }, [isVisible, updateMetrics]);

    if (!isVisible || !metrics) return null;

    const targets = checkPriceListPerformanceTargets(metrics);
    const formatMetric = (value: number | undefined, unit: string) => {
        if (value === undefined) return 'N/A';
        return `${value.toLocaleString()}${unit}`;
    };

    return (
        <div
            className="fixed bottom-4 right-4 z-[9999] rounded-lg p-4 font-mono text-xs max-w-xs"
            style={{
                background: 'rgba(30, 30, 30, 0.95)',
                border: '1px solid rgba(119, 82, 98, 0.5)',
                color: '#eee',
                boxShadow: '0 8px 32px -8px rgba(0, 0, 0, 0.3)',
                backdropFilter: 'blur(8px)',
            }}
        >
            <div className="mb-2 font-bold text-white">Price List Web Vitals</div>

            <div className="space-y-1.5 mb-3">
                <div className="flex justify-between">
                    <span
                        className={
                            metrics.lcp && metrics.lcp > 1800 ? 'text-red-400' : 'text-green-400'
                        }
                    >
                        LCP:
                    </span>
                    <span>{formatMetric(metrics.lcp, 'ms')}</span>
                </div>
                <div className="flex justify-between">
                    <span
                        className={
                            metrics.cls && metrics.cls > 0.05 ? 'text-red-400' : 'text-green-400'
                        }
                    >
                        CLS:
                    </span>
                    <span>{metrics.cls?.toFixed(4)}</span>
                </div>
                <div className="flex justify-between">
                    <span
                        className={
                            metrics.inp && metrics.inp > 200 ? 'text-red-400' : 'text-green-400'
                        }
                    >
                        INP:
                    </span>
                    <span>{formatMetric(metrics.inp, 'ms')}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                    <span>TTFB:</span>
                    <span>{formatMetric(metrics.ttfb, 'ms')}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                    <span>FCP:</span>
                    <span>{formatMetric(metrics.fcp, 'ms')}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                    <span>Load:</span>
                    <span>{formatMetric(metrics.pageLoadTime, 'ms')}</span>
                </div>
            </div>

            <div className="border-t border-gray-600 pt-2 mt-2">
                <div
                    className={
                        targets.passed ? 'text-green-400 font-bold' : 'text-red-400 font-bold'
                    }
                >
                    {targets.passed ? '✓ PASSED' : '✗ VIOLATIONS'}
                </div>
                {targets.violations.length > 0 && (
                    <div className="text-red-300 text-[10px] mt-1 space-y-0.5">
                        {targets.violations.map((violation, i) => (
                            <div key={i}>• {violation}</div>
                        ))}
                    </div>
                )}
            </div>

            <button
                onClick={() => {
                    reportPriceListMetrics();
                    console.log('📊 Metrics reported:', metrics);
                }}
                className="mt-2 w-full rounded px-2 py-1 text-[10px] font-bold uppercase tracking-wider"
                style={{
                    background: 'rgba(119, 82, 98, 0.4)',
                    border: '1px solid rgba(119, 82, 98, 0.6)',
                    color: '#aaa',
                    transition: 'all 0.2s ease',
                    cursor: 'pointer',
                }}
                onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(119, 82, 98, 0.6)';
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(119, 82, 98, 0.4)';
                }}
            >
                Report
            </button>
        </div>
    );
}

export default PriceListWebVitals;
