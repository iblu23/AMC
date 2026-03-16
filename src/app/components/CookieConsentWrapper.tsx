'use client';

import { CookieConsentProvider } from '@/contexts/CookieConsentContext';
import { CookieBanner } from '@/components/cookies/CookieBanner';
import { CookieSettingsTrigger } from '@/components/cookies/CookieSettingsTrigger';
import { ConsentGatedAnalytics } from './ConsentGatedAnalytics';
import type { ReactNode } from 'react';

type CookieConsentWrapperProps = {
    children: ReactNode;
    geoCountry?: string | null;
    cspNonce?: string;
    gaMeasurementId?: string;
    posthogKey?: string;
    posthogHost?: string;
    hotjarSiteId?: string;
    hotjarSnippetVersion?: string;
    mixpanelToken?: string;
    mixpanelApiHost?: string;
    contentsquareScriptSrc?: string;
};

export function CookieConsentWrapper({
    children,
    geoCountry,
    ...analyticsProps
}: CookieConsentWrapperProps) {
    return (
        <CookieConsentProvider geoCountry={geoCountry}>
            {children}
            <CookieBanner />
            <CookieSettingsTrigger />
            <ConsentGatedAnalytics {...analyticsProps} />
        </CookieConsentProvider>
    );
}
