import type { Metadata, Viewport } from 'next';
import AuthProvider from '@/components/auth-provider';
import ConsentBannerWrapper from '@/components/consent-banner-wrapper';
import './globals.css';

export const viewport: Viewport = {
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: '#f5f0eb' },
        { media: '(prefers-color-scheme: dark)', color: '#1a1614' },
    ],
    width: 'device-width',
    initialScale: 1,
    maximumScale: 5,
};

export const metadata: Metadata = {
    metadataBase: new URL('https://artmedicalcenter.pl'),
    title: {
        default: 'Art Medical Center — Medycyna Estetyczna Szczecin',
        template: '%s | Art Medical Center',
    },
    description:
        'Art Medical Center — luksusowa klinika medycyny estetycznej i chirurgii plastycznej w Szczecinie. Najwyższy standard opieki i nowoczesne zabiegi.',
    keywords: [
        'medycyna estetyczna',
        'chirurgia plastyczna',
        'Szczecin',
        'klinika',
        'zabiegi estetyczne',
        'Art Medical Center',
    ],
    authors: [{ name: 'Art Medical Center' }],
    creator: 'Art Medical Center',
    publisher: 'Art Medical Center',
    icons: { icon: '/favicon.png' },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
        },
    },
    openGraph: {
        type: 'website',
        locale: 'pl_PL',
        alternateLocale: ['en_US', 'de_DE'],
        siteName: 'Art Medical Center',
        images: [
            {
                url: '/images/brand/og-image.jpg',
                width: 1200,
                height: 630,
                alt: 'Art Medical Center — Medycyna Estetyczna Szczecin',
            },
        ],
    },
    twitter: {
        card: 'summary_large_image',
    },
    category: 'medical',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <AuthProvider>
            {children}
            <ConsentBannerWrapper />
        </AuthProvider>
    );
}
