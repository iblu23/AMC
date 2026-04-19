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

    const isContentSquareEnabled =
        isEnabled(process.env.NEXT_PUBLIC_ENABLE_CONTENTSQUARE) ||
        isEnabled(process.env.VITE_ENABLE_CONTENTSQUARE);

    const contentSquareScriptSrc = isContentSquareEnabled
        ? process.env.NEXT_PUBLIC_CONTENTSQUARE_UXA_SRC ||
          'https://t.contentsquare.net/uxa/59fe185985515.js'
        : undefined;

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
                posthogKey={process.env.NEXT_PUBLIC_POSTHOG_KEY || process.env.VITE_POSTHOG_KEY}
                posthogHost={process.env.NEXT_PUBLIC_POSTHOG_HOST || process.env.VITE_POSTHOG_HOST}
                hotjarSiteId={
                    process.env.NEXT_PUBLIC_HOTJAR_SITE_ID || process.env.VITE_HOTJAR_SITE_ID
                }
                hotjarSnippetVersion={
                    process.env.NEXT_PUBLIC_HOTJAR_SNIPPET_VERSION ||
                    process.env.VITE_HOTJAR_SNIPPET_VERSION
                }
                mixpanelToken={
                    process.env.NEXT_PUBLIC_MIXPANEL_TOKEN || process.env.VITE_MIXPANEL_TOKEN
                }
                mixpanelApiHost={process.env.NEXT_PUBLIC_MIXPANEL_API_HOST}
                contentsquareScriptSrc={contentSquareScriptSrc}
                routeGroup={routeGroup}
            />
        </>
    );
}
