'use client';

import { useCookieConsent } from '@/contexts/CookieConsentContext';
import { AnalyticsTracker } from './AnalyticsTracker';
import { VercelInsights } from './VercelInsights';

type ConsentGatedAnalyticsProps = {
    cspNonce?: string;
    gaMeasurementId?: string;
    routeGroup: 'marketing' | 'booking';
};

export function ConsentGatedAnalytics(props: ConsentGatedAnalyticsProps) {
    const { preferences, hasConsented } = useCookieConsent();

    const analyticsAllowed = hasConsented && preferences.analytics;
    const functionalAllowed = hasConsented && preferences.functional;

    return (
        <>
            {analyticsAllowed && (
                <AnalyticsTracker
                    cspNonce={props.cspNonce}
                    gaMeasurementId={props.gaMeasurementId}
                    routeGroup={props.routeGroup}
                />
            )}
            {functionalAllowed && <VercelInsights />}
        </>
    );
}