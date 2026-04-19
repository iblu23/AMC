'use client';

import { CookieConsentProvider } from '@/contexts/CookieConsentContext';
import { CookieBanner } from '@/components/cookies/CookieBanner';
import { CookieSettingsTrigger } from '@/components/cookies/CookieSettingsTrigger';
import type { ReactNode } from 'react';

type CookieConsentWrapperProps = {
    children: ReactNode;
    geoCountry?: string | null;
};

export function CookieConsentWrapper({ children, geoCountry }: CookieConsentWrapperProps) {
    return (
        <CookieConsentProvider geoCountry={geoCountry}>
            {children}
            <CookieBanner />
            <CookieSettingsTrigger />
        </CookieConsentProvider>
    );
}
