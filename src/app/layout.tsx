/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { Cormorant, Open_Sans, Playfair_Display } from 'next/font/google';
import '../index.css';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { DEFAULT_FONT_FAMILIES } from '@/config/fonts';

const headingFont = Playfair_Display({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '500', '600', '700'],
    display: 'swap',
    variable: '--font-playfair-display',
});

const bodyFont = Open_Sans({
    subsets: ['latin', 'latin-ext'],
    weight: ['300', '400', '500', '600', '700'],
    display: 'swap',
    variable: '--font-open-sans',
});

const accentFont = Cormorant({
    subsets: ['latin', 'latin-ext'],
    weight: ['300', '400', '500', '600', '700'],
    display: 'swap',
    variable: '--font-cormorant',
});

export const metadata: Metadata = {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://artmedicalcenter.pl'),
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

    const defaultFontVars = {
        '--font-heading': `${headingFont.style.fontFamily}, serif`,
        '--font-body': `${bodyFont.style.fontFamily}, sans-serif`,
        '--font-accent': `${accentFont.style.fontFamily}, serif`,
        '--font-heading-name': headingFont.style.fontFamily,
        '--font-body-name': bodyFont.style.fontFamily,
        '--font-accent-name': accentFont.style.fontFamily,
    } as Record<string, string>;

    return (
        <html lang={lang} data-scroll-behavior="smooth" suppressHydrationWarning>
            <head />
            <body
                className={`${headingFont.variable} ${bodyFont.variable} ${accentFont.variable}`}
                style={defaultFontVars}
                data-font-heading={DEFAULT_FONT_FAMILIES.heading}
                data-font-body={DEFAULT_FONT_FAMILIES.body}
                data-font-accent={DEFAULT_FONT_FAMILIES.accent}
            >
                <ErrorBoundary>{children}</ErrorBoundary>
            </body>
        </html>
    );
}
