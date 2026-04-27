'use client';

import dynamic from 'next/dynamic';
import { useMemo } from 'react';

const PriceListWebVitals = dynamic(
    () => import('@/components/performance/PriceListWebVitals'),
    { ssr: false }
);

const DEFAULT_SAMPLE_RATE = 0.1;

function shouldEnableSampling(): boolean {
    if (typeof window === 'undefined') {
        return false;
    }

    const url = new URL(window.location.href);
    if (url.searchParams.has('vitals-debug') || localStorage.getItem('vitals-debug') === '1') {
        return true;
    }

    return Math.random() < DEFAULT_SAMPLE_RATE;
}

/**
 * Loads the heavier vitals collector as a separate async chunk
 * so /cennik initial hydration is not penalized for all users.
 */
export function PriceListWebVitalsClient() {
    const shouldLoadCollector = useMemo(() => shouldEnableSampling(), []);
    return shouldLoadCollector ? <PriceListWebVitals /> : null;
}

