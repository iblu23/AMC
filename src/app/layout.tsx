/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import {
    Cormorant,
    Playfair_Display,
    Lato,
    Josefin_Sans,
    Raleway,
    Mulish,
    Work_Sans,
    Prata,
    Allura,
} from 'next/font/google';
import '../index.css';
import { headers } from 'next/headers';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { DEFAULT_FONT_FAMILIES } from '@/config/fonts';
import { CookieConsentWrapper } from '@/app/components/CookieConsentWrapper';

const headingFont = Playfair_Display({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '500', '600', '700'],
    display: 'swap',
    variable: '--font-playfair-display',
});

const bodyFont = Lato({
    subsets: ['latin', 'latin-ext'],
    weight: ['100', '300', '400', '700', '900'],
    display: 'swap',
    variable: '--font-lato',
});

const accentFont = Cormorant({
    subsets: ['latin', 'latin-ext'],
    weight: ['300', '400', '500', '600', '700'],
    display: 'swap',
    variable: '--font-cormorant',
});

// Additional bundled fonts available for admin picker and pairings
const prataFont = Prata({
    subsets: ['latin'],
    weight: ['400'],
    display: 'swap',
    preload: false,
    variable: '--font-prata',
});

const ralewayFont = Raleway({
    subsets: ['latin'],
    weight: ['300', '400', '500', '600', '700'],
    display: 'swap',
    preload: false,
    variable: '--font-raleway',
});

const mulishFont = Mulish({
    subsets: ['latin'],
    weight: ['300', '400', '500', '600', '700'],
    display: 'swap',
    preload: false,
    variable: '--font-mulish',
});

const josefinFont = Josefin_Sans({
    subsets: ['latin'],
    weight: ['300', '400', '600', '700'],
    display: 'swap',
    preload: false,
    variable: '--font-josefin-sans',
});

const workSansFont = Work_Sans({
    subsets: ['latin'],
    weight: ['300', '400', '500', '600', '700'],
    display: 'swap',
    preload: false,
    variable: '--font-work-sans',
});

const alluraFont = Allura({
    subsets: ['latin'],
    weight: ['400'],
    display: 'swap',
    preload: false,
    variable: '--font-allura',
});

export const metadata: Metadata = {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://artmedicalcenter.pl'),
    icons: {
        icon: [{ url: '/favicon.png', type: 'image/png' }],
        shortcut: ['/favicon.png'],
        apple: [{ url: '/favicon.png', type: 'image/png' }],
    },
    title: {
        default: 'Art Medical Center – Plastic Surgery & Aesthetic Medicine Szczecin',
        template: '%s | Art Medical Center',
    },
    description:
        'Board-certified plastic surgery and aesthetic medicine at Art Medical Center AMC in Szczecin, Poland. Rhinoplasty, breast augmentation, facelift, and more.',
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
        },
    },
    openGraph: {
        type: 'website',
        siteName: 'Art Medical Center',
        locale: 'pl_PL',
        alternateLocale: ['en_US', 'de_DE'],
    },
    twitter: {
        card: 'summary_large_image',
    },
    verification: {
        google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    },
};

export default async function RootLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ locale?: string }>;
}) {
    const { locale } = await params;
    const lang = locale && ['pl', 'en', 'de'].includes(locale) ? locale : 'pl';

    const reqHeaders = await headers();
    const geoCountry = reqHeaders.get('x-geo-country') ?? undefined;

    const defaultFontVars = {
        '--font-heading': `${headingFont.style.fontFamily}, serif`,
        '--font-body': `${bodyFont.style.fontFamily}, sans-serif`,
        '--font-accent': `${accentFont.style.fontFamily}, serif`,
        '--font-heading-name': headingFont.style.fontFamily,
        '--font-body-name': bodyFont.style.fontFamily,
        '--font-accent-name': accentFont.style.fontFamily,
        '--font-prata-name': prataFont.style.fontFamily,
        '--font-raleway-name': ralewayFont.style.fontFamily,
        '--font-mulish-name': mulishFont.style.fontFamily,
        '--font-josefin-name': josefinFont.style.fontFamily,
        '--font-work-sans-name': workSansFont.style.fontFamily,
        '--font-allura-name': alluraFont.style.fontFamily,
    } as Record<string, string>;

    return (
        <html lang={lang} data-scroll-behavior="smooth" suppressHydrationWarning>
            <head />
            <body
                className={`
                    ${headingFont.variable} ${bodyFont.variable} ${accentFont.variable}
                    ${prataFont.variable} ${ralewayFont.variable} ${mulishFont.variable}
                    ${josefinFont.variable} ${workSansFont.variable} ${alluraFont.variable}
                `}
                style={defaultFontVars}
                data-font-heading={DEFAULT_FONT_FAMILIES.heading}
                data-font-body={DEFAULT_FONT_FAMILIES.body}
                data-font-accent={DEFAULT_FONT_FAMILIES.accent}
            >
                <ErrorBoundary>
                    <CookieConsentWrapper
                        geoCountry={geoCountry}
                        gaMeasurementId={
                            process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ||
                            process.env.VITE_GA_TRACKING_ID
                        }
                        posthogKey={
                            process.env.NEXT_PUBLIC_POSTHOG_KEY || process.env.VITE_POSTHOG_KEY
                        }
                        posthogHost={
                            process.env.NEXT_PUBLIC_POSTHOG_HOST || process.env.VITE_POSTHOG_HOST
                        }
                        hotjarSiteId={
                            process.env.NEXT_PUBLIC_HOTJAR_SITE_ID ||
                            process.env.VITE_HOTJAR_SITE_ID
                        }
                        hotjarSnippetVersion={
                            process.env.NEXT_PUBLIC_HOTJAR_SNIPPET_VERSION ||
                            process.env.VITE_HOTJAR_SNIPPET_VERSION
                        }
                        mixpanelToken={
                            process.env.NEXT_PUBLIC_MIXPANEL_TOKEN ||
                            process.env.VITE_MIXPANEL_TOKEN
                        }
                        mixpanelApiHost={process.env.NEXT_PUBLIC_MIXPANEL_API_HOST}
                        contentsquareScriptSrc={
                            process.env.NEXT_PUBLIC_CONTENTSQUARE_UXA_SRC ||
                            'https://t.contentsquare.net/uxa/59fe185985515.js'
                        }
                    >
                        {children}
                    </CookieConsentWrapper>
                </ErrorBoundary>
            </body>
        </html>
    );
}
