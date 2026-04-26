import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '../i18n/routing';
import { CookieConsentWrapper } from '../components/CookieConsentWrapper';
import { WebVitalsMonitorLoader } from '@/components/performance/WebVitalsMonitorLoader';
import { GoogleAnalyticsConsentLoader } from '@/components/analytics/GoogleAnalyticsConsentLoader';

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

    return (
        <NextIntlClientProvider messages={messages}>
            <CookieConsentWrapper>
                {children}
                <GoogleAnalyticsConsentLoader
                    measurementId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID}
                />
                <WebVitalsMonitorLoader />
            </CookieConsentWrapper>
        </NextIntlClientProvider>
    );
}
