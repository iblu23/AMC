'use client';

import { useEffect, useState, type ComponentType } from 'react';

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

export function VercelInsights() {
    const [components, setComponents] = useState<InsightsState>({
        AnalyticsComponent: null,
        SpeedInsightsComponent: null,
    });

    useEffect(() => {
        let isMounted = true;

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

        return () => {
            isMounted = false;
        };
    }, []);

    const { AnalyticsComponent, SpeedInsightsComponent } = components;

    return (
        <>
            {AnalyticsComponent ? <AnalyticsComponent /> : null}
            {SpeedInsightsComponent ? <SpeedInsightsComponent /> : null}
        </>
    );
}
