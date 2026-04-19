import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { routing } from '../i18n/routing';
import { Providers } from '../providers';
import { CookieConsentWrapper } from '../components/CookieConsentWrapper';
import { WebVitalsMonitorLoader } from '@/components/performance/WebVitalsMonitorLoader';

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

    return (
        <NextIntlClientProvider messages={messages}>
            <Providers>
                <CookieConsentWrapper geoCountry={geoCountry}>
                    {children}
                    <WebVitalsMonitorLoader />
                </CookieConsentWrapper>
            </Providers>
        </NextIntlClientProvider>
    );
}
