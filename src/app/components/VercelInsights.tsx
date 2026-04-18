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

function canLoadVercelInsights(): boolean {
    if (typeof window === 'undefined') {
        return false;
    }

    if (process.env.NODE_ENV !== 'production') {
        return false;
    }

    const host = window.location.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
        return false;
    }

    return true;
}

function canLoadSpeedInsights(): boolean {
    // Opt-in only: prevents repeated /_vercel/insights/vitals noise
    // on environments where Vercel speed-insights transport is unavailable.
    return process.env.NEXT_PUBLIC_ENABLE_VERCEL_SPEED_INSIGHTS === 'true';
}

export function VercelInsights() {
    const vercelEnabled = canLoadVercelInsights();
    const [components, setComponents] = useState<InsightsState>({
        AnalyticsComponent: null,
        SpeedInsightsComponent: null,
    });

    useEffect(() => {
        let isMounted = true;

        if (!vercelEnabled) {
            return () => {
                isMounted = false;
            };
        }

        waitForUserReady().then(() => {
            if (!isMounted) return;

            const speedInsightsPromise = canLoadSpeedInsights()
                ? import('@vercel/speed-insights/next').catch(() => null)
                : Promise.resolve(null);

            Promise.all([
                import('@vercel/analytics/react').catch(() => null),
                speedInsightsPromise,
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
    }, [vercelEnabled]);

    const { AnalyticsComponent, SpeedInsightsComponent } = components;

    return (
        <>
            {AnalyticsComponent ? <AnalyticsComponent /> : null}
            {SpeedInsightsComponent ? <SpeedInsightsComponent /> : null}
            {vercelEnabled ? <VercelSegmentedPerf /> : null}
        </>
    );
}
