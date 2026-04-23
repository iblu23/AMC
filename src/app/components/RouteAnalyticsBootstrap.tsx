import { headers } from 'next/headers';
import { resolveCspNonceFromHeaders } from '@/lib/security/cspNonce';
import { ConsentGatedAnalytics } from './ConsentGatedAnalytics';
import { PartytownExperimentBootstrap } from './PartytownExperimentBootstrap';

type RouteAnalyticsBootstrapProps = {
    routeGroup: 'marketing' | 'booking';
};

function isEnabled(value: string | undefined, defaultValue = false): boolean {
    if (typeof value !== 'string') {
        return defaultValue;
    }

    return value.toLowerCase() === 'true';
}

function parseSplitPercent(value: string | undefined, fallback = 0): number {
    if (!value) {
        return fallback;
    }

    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed)) {
        return fallback;
    }

    return parsed;
}

export async function RouteAnalyticsBootstrap({ routeGroup }: RouteAnalyticsBootstrapProps) {
    const reqHeaders = await headers();
    const cspNonce = resolveCspNonceFromHeaders(reqHeaders);

    const partytownEnabled = isEnabled(
        process.env.NEXT_PUBLIC_ENABLE_ANALYTICS_PARTYTOWN_EXPERIMENT
    );
    const partytownSplit = parseSplitPercent(
        process.env.NEXT_PUBLIC_ANALYTICS_PARTYTOWN_TRAFFIC_SPLIT,
        0
    );

    return (
        <>
            <PartytownExperimentBootstrap
                enabled={partytownEnabled}
                trafficSplitPercent={partytownSplit}
                routeGroup={routeGroup}
            />
            <ConsentGatedAnalytics
                cspNonce={cspNonce}
                gaMeasurementId={
                    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ||
                    process.env.VITE_GA_TRACKING_ID ||
                    'G-NZL169Y5WL'
                }
                routeGroup={routeGroup}
            />
        </>
    );
}
