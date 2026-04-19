'use client';

import { useCookieConsent } from '@/contexts/CookieConsentContext';
import { AnalyticsTracker } from './AnalyticsTracker';
import { VercelInsights } from './VercelInsights';

type ConsentGatedAnalyticsProps = {
    cspNonce?: string;
    gaMeasurementId?: string;
    posthogKey?: string;
    posthogHost?: string;
    hotjarSiteId?: string;
    hotjarSnippetVersion?: string;
    mixpanelToken?: string;
    mixpanelApiHost?: string;
    contentsquareScriptSrc?: string;
    routeGroup: 'marketing' | 'booking';
};

export function ConsentGatedAnalytics(props: ConsentGatedAnalyticsProps) {
    const { preferences, hasConsented } = useCookieConsent();

    const analyticsAllowed = hasConsented && preferences.analytics;
    const marketingAllowed = hasConsented && preferences.marketing;
    const functionalAllowed = hasConsented && preferences.functional;

    return (
        <>
            {analyticsAllowed && (
                <AnalyticsTracker
                    cspNonce={props.cspNonce}
                    gaMeasurementId={props.gaMeasurementId}
                    posthogKey={props.posthogKey}
                    posthogHost={props.posthogHost}
                    hotjarSiteId={marketingAllowed ? props.hotjarSiteId : undefined}
                    hotjarSnippetVersion={marketingAllowed ? props.hotjarSnippetVersion : undefined}
                    mixpanelToken={marketingAllowed ? props.mixpanelToken : undefined}
                    mixpanelApiHost={marketingAllowed ? props.mixpanelApiHost : undefined}
                    contentsquareScriptSrc={
                        marketingAllowed ? props.contentsquareScriptSrc : undefined
                    }
                    routeGroup={props.routeGroup}
                />
            )}
            {functionalAllowed && <VercelInsights />}
        </>
    );
}
