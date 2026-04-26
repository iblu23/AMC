import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { routing } from '../i18n/routing';
import { CookieConsentWrapper } from '../components/CookieConsentWrapper';
import { WebVitalsMonitorLoader } from '@/components/performance/WebVitalsMonitorLoader';
import { GoogleAnalyticsConsentLoader } from '@/components/analytics/GoogleAnalyticsConsentLoader';
import { resolveCspNonceFromHeaders } from '@/lib/security/cspNonce';

export default async function LocaleLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;

    if (!routing.locales.includes(locale as 'pl' | 'en' | 'de')) {
        notFound();
    }

    const messages = await getMessages();
    const reqHeaders = await headers();
    const geoCountry = reqHeaders.get('x-geo-country') ?? undefined;
    const cspNonce = resolveCspNonceFromHeaders(reqHeaders);
    const normalizedCspNonce = cspNonce?.trim() ? cspNonce : undefined;

    return (
        <NextIntlClientProvider messages={messages}>
            <CookieConsentWrapper geoCountry={geoCountry}>
                {children}
                <GoogleAnalyticsConsentLoader
                    measurementId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID}
                    nonce={normalizedCspNonce}
                />
                <WebVitalsMonitorLoader />
            </CookieConsentWrapper>
        </NextIntlClientProvider>
    );
}
