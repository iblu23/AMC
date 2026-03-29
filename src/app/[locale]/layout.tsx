import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { routing } from '../i18n/routing';
import { Providers } from '../providers';
import { CookieConsentWrapper } from '../components/CookieConsentWrapper';
import { WebVitalsMonitorLoader } from '@/components/performance/WebVitalsMonitorLoader';

function resolveCspNonce(reqHeaders: Headers): string | undefined {
    const nonceCandidate =
        reqHeaders.get('x-csp-nonce') ?? reqHeaders.get('x-middleware-request-x-csp-nonce');

    if (!nonceCandidate || nonceCandidate.trim().length === 0) {
        return undefined;
    }

    return nonceCandidate;
}

export default async function LocaleLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;

    const isContentSquareEnabled =
        (
            process.env.NEXT_PUBLIC_ENABLE_CONTENTSQUARE ||
            process.env.VITE_ENABLE_CONTENTSQUARE ||
            'false'
        ).toLowerCase() === 'true';

    const contentSquareScriptSrc = isContentSquareEnabled
        ? process.env.NEXT_PUBLIC_CONTENTSQUARE_UXA_SRC ||
          'https://t.contentsquare.net/uxa/59fe185985515.js'
        : undefined;

    if (!routing.locales.includes(locale as 'pl' | 'en' | 'de')) {
        notFound();
    }

    const messages = await getMessages();
    const reqHeaders = await headers();
    const geoCountry = reqHeaders.get('x-geo-country') ?? undefined;
    const cspNonce = resolveCspNonce(reqHeaders);

    return (
        <NextIntlClientProvider messages={messages}>
            <Providers>
                <CookieConsentWrapper
                    geoCountry={geoCountry}
                    cspNonce={cspNonce}
                    gaMeasurementId={
                        process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || process.env.VITE_GA_TRACKING_ID
                    }
                    posthogKey={process.env.NEXT_PUBLIC_POSTHOG_KEY || process.env.VITE_POSTHOG_KEY}
                    posthogHost={
                        process.env.NEXT_PUBLIC_POSTHOG_HOST || process.env.VITE_POSTHOG_HOST
                    }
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
                >
                    {children}
                    <WebVitalsMonitorLoader />
                </CookieConsentWrapper>
            </Providers>
        </NextIntlClientProvider>
    );
}
