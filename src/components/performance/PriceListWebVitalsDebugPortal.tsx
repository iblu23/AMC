'use client';

import { useCallback, useEffect, useState } from 'react';
import {
    checkPriceListPerformanceTargets,
    getPriceListMetrics,
    reportPriceListMetrics,
    type PriceListMetrics,
} from '@/lib/performance/priceListMetrics';

export function PriceListWebVitalsDebugPortal() {
    const [metrics, setMetrics] = useState<PriceListMetrics | null>(null);

    const updateMetrics = useCallback(() => {
        const currentMetrics = getPriceListMetrics();
        setMetrics(currentMetrics);
    }, []);

    useEffect(() => {
        const interval = setInterval(updateMetrics, 500);
        updateMetrics();
        return () => clearInterval(interval);
    }, [updateMetrics]);

    if (!metrics) return null;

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
                    <span className={metrics.lcp && metrics.lcp > 1800 ? 'text-red-400' : 'text-green-400'}>
                        LCP:
                    </span>
                    <span>{formatMetric(metrics.lcp, 'ms')}</span>
                </div>
                <div className="flex justify-between">
                    <span className={metrics.cls && metrics.cls > 0.05 ? 'text-red-400' : 'text-green-400'}>
                        CLS:
                    </span>
                    <span>{metrics.cls?.toFixed(4)}</span>
                </div>
                <div className="flex justify-between">
                    <span className={metrics.inp && metrics.inp > 200 ? 'text-red-400' : 'text-green-400'}>
                        INP:
                    </span>
                    <span>{formatMetric(metrics.inp, 'ms')}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                    <span>TTFB:</span>
                    <span>{formatMetric(metrics.ttfb, 'ms')}</span>
                </div>
            </div>
            <button
                onClick={() => {
                    reportPriceListMetrics();
                }}
                className="mt-2 w-full rounded px-2 py-1 text-[10px] font-bold uppercase tracking-wider"
                style={{
                    background: 'rgba(119, 82, 98, 0.4)',
                    border: '1px solid rgba(119, 82, 98, 0.6)',
                    color: '#aaa',
                }}
            >
                {targets.passed ? 'Report (PASS)' : 'Report (VIOLATIONS)'}
            </button>
        </div>
    );
}
