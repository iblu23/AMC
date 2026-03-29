'use client';

import { useEffect, useState, type ComponentType } from 'react';
import { VercelSegmentedPerf } from './VercelSegmentedPerf';

type ClientComponent = ComponentType<Record<string, never>>;

type InsightsState = {
    AnalyticsComponent: ClientComponent | null;
    SpeedInsightsComponent: ClientComponent | null;
};

function getNamedComponent(moduleValue: unknown, exportName: string): ClientComponent | null {
    if (!moduleValue || typeof moduleValue !== 'object') {
        return null;
    }

    const candidate = (moduleValue as Record<string, unknown>)[exportName];
    return typeof candidate === 'function' ? (candidate as ClientComponent) : null;
}

function waitForUserReady(): Promise<void> {
    if (typeof window === 'undefined') {
        return Promise.resolve();
    }

    return new Promise((resolve) => {
        let done = false;
        const finish = () => {
            if (done) return;
            done = true;
            cleanup();
            resolve();
        };

        const onReadySignal = () => finish();

        const cleanup = () => {
            window.removeEventListener('pointerdown', onReadySignal, true);
            window.removeEventListener('keydown', onReadySignal, true);
            window.removeEventListener('scroll', onReadySignal, true);
            document.removeEventListener('visibilitychange', onReadySignal, true);
        };

        window.addEventListener('pointerdown', onReadySignal, true);
        window.addEventListener('keydown', onReadySignal, true);
        window.addEventListener('scroll', onReadySignal, true);
        document.addEventListener('visibilitychange', onReadySignal, true);

        if ('requestIdleCallback' in window) {
            window.requestIdleCallback(() => finish(), { timeout: 4000 });
        } else {
            globalThis.setTimeout(() => finish(), 3500);
        }
    });
}

export function VercelInsights() {
    const [components, setComponents] = useState<InsightsState>({
        AnalyticsComponent: null,
        SpeedInsightsComponent: null,
    });

    useEffect(() => {
        let isMounted = true;

        waitForUserReady().then(() => {
            if (!isMounted) return;

            Promise.all([
                import('@vercel/analytics/react').catch(() => null),
                import('@vercel/speed-insights/next').catch(() => null),
            ]).then(([analyticsModule, speedInsightsModule]) => {
                if (!isMounted) {
                    return;
                }

                setComponents({
                    AnalyticsComponent: getNamedComponent(analyticsModule, 'Analytics'),
                    SpeedInsightsComponent: getNamedComponent(speedInsightsModule, 'SpeedInsights'),
                });
            });
        });

        return () => {
            isMounted = false;
        };
    }, []);

    const { AnalyticsComponent, SpeedInsightsComponent } = components;

    return (
        <>
            {AnalyticsComponent ? <AnalyticsComponent /> : null}
            {SpeedInsightsComponent ? <SpeedInsightsComponent /> : null}
            <VercelSegmentedPerf />
        </>
    );
}
