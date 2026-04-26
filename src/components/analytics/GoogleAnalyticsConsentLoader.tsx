'use client';

import Script from 'next/script';
import { useCookieConsent } from '@/contexts/CookieConsentContext';

type GoogleAnalyticsConsentLoaderProps = {
    measurementId?: string;
    nonce?: string;
};

export function GoogleAnalyticsConsentLoader({
    measurementId,
    nonce,
}: GoogleAnalyticsConsentLoaderProps) {
    const { preferences } = useCookieConsent();

    if (!measurementId || !preferences.analytics) {
        return null;
    }

    return (
        <>
            <Script
                nonce={nonce}
                src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
                strategy="lazyOnload"
            />
            <Script id="google-analytics" nonce={nonce} strategy="lazyOnload">
                {`
                    window.dataLayer = window.dataLayer || [];
                    function gtag(){dataLayer.push(arguments);}
                    gtag('js', new Date());
                    gtag('config', '${measurementId}');
                `}
            </Script>
        </>
    );
}
