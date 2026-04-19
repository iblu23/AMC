'use client';

import { useEffect, useMemo, useState } from 'react';
import Script from 'next/script';
import { emitAnalyticsQaEvent } from '@/lib/analytics/qa';

type PartytownExperimentBootstrapProps = {
    enabled: boolean;
    trafficSplitPercent: number;
    routeGroup: string;
};

type ExperimentVariant = 'control' | 'worker';

const EXPERIMENT_STORAGE_KEY = 'amc:analytics:partytown-variant';

function clampTrafficSplit(value: number): number {
    if (!Number.isFinite(value)) return 0;
    return Math.max(0, Math.min(100, Math.round(value)));
}

function getExperimentVariant(splitPercent: number): ExperimentVariant {
    if (typeof window === 'undefined') {
        return 'control';
    }

    const stored = window.localStorage.getItem(EXPERIMENT_STORAGE_KEY);
    if (stored === 'control' || stored === 'worker') {
        return stored;
    }

    const variant: ExperimentVariant = Math.random() * 100 < splitPercent ? 'worker' : 'control';
    window.localStorage.setItem(EXPERIMENT_STORAGE_KEY, variant);
    return variant;
}

export function PartytownExperimentBootstrap({
    enabled,
    trafficSplitPercent,
    routeGroup,
}: PartytownExperimentBootstrapProps) {
    const [variant, setVariant] = useState<ExperimentVariant>('control');
    const normalizedSplit = useMemo(
        () => clampTrafficSplit(trafficSplitPercent),
        [trafficSplitPercent]
    );

    useEffect(() => {
        if (!enabled || typeof window === 'undefined') {
            return;
        }

        const resolvedVariant = getExperimentVariant(normalizedSplit);
        setVariant(resolvedVariant);

        const workerEnabled = resolvedVariant === 'worker';
        (window as Window & { __amcPartytownExperiment?: boolean }).__amcPartytownExperiment =
            workerEnabled;

        emitAnalyticsQaEvent({
            routePath: window.location.pathname,
            routeGroup,
            stage: 'experiment_assignment',
            provider: 'partytown',
            details: {
                enabled,
                variant: resolvedVariant,
                trafficSplitPercent: normalizedSplit,
            },
        });
    }, [enabled, normalizedSplit, routeGroup]);

    if (!enabled || variant !== 'worker') {
        return null;
    }

    return (
        <>
            <Script
                id="amc-partytown-config"
                strategy="afterInteractive"
                dangerouslySetInnerHTML={{
                    __html: "window.partytown = { forward: ['dataLayer.push', 'gtag', 'posthog.capture', 'mixpanel.track', 'hj'] };",
                }}
            />
            <Script
                id="amc-partytown-runtime"
                src="https://cdn.builder.io/js/partytown/partytown.js"
                strategy="lazyOnload"
            />
        </>
    );
}
