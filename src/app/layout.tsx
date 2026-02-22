/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import '../index.css';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { accentFont, bodyFont, headingFont } from './fonts';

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

    return (
        <html lang={lang} data-scroll-behavior="smooth" suppressHydrationWarning>
            <head />
            <body className={`${headingFont.variable} ${bodyFont.variable} ${accentFont.variable}`}>
                <ErrorBoundary>{children}</ErrorBoundary>
            </body>
        </html>
    );
}
