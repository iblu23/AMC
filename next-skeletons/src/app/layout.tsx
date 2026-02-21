/**
 * NEXT.JS PREP: Root Layout
 * Replaces: src/main.tsx + index.html
 * Providers: ThemeConfigProvider, FontSettingsProvider, QueryClientProvider
 * 
 * MIGRATION NOTES:
 * - Move <head> meta from index.html to metadata export
 * - Move Google Fonts to next/font/google
 * - Move metric-matched fallback @font-face to globals.css
 * - Wrap client providers in a separate 'use client' Providers component
 * - Import globals.css here
 */

import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
// import { Providers } from '@/components/Providers'; // 'use client' wrapper
// import './globals.css';

const inter = Inter({ subsets: ['latin', 'latin-ext'] });

export const metadata: Metadata = {
  metadataBase: new URL('https://artmedicalcenter-vision.vercel.app'),
  title: {
    default: 'Art Medical Center AMC – Plastic Surgery & Aesthetic Medicine Szczecin',
    template: '%s | Art Medical Center',
  },
  description:
    'Board-certified plastic surgery and aesthetic medicine clinic in Szczecin, Poland. Rhinoplasty, breast augmentation, liposuction, facelift. International patients welcome.',
  keywords: [
    'plastic surgery Szczecin',
    'aesthetic medicine',
    'rhinoplasty Europe',
    'breast augmentation Poland',
    'Art Medical Center',
    'chirurgia plastyczna',
    'medycyna estetyczna',
  ],
  authors: [{ name: 'Art Medical Center AMC' }],
  robots: {
    index: true,
    follow: true,
    'max-image-preview': 'large',
    'max-snippet': -1,
    'max-video-preview': -1,
  },
  openGraph: {
    type: 'website',
    locale: 'pl_PL',
    alternateLocale: ['en_US', 'de_DE'],
    siteName: 'Art Medical Center',
    images: [{ url: '/images/brand/og-image.jpg', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
  },
  other: {
    'geo.region': 'PL-32',
    'geo.placename': 'Szczecin',
    'geo.position': '53.42266851384889;14.540602253328005',
    ICBM: '53.42266851384889, 14.540602253328005',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
  themeColor: '#6f4d7c',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pl" suppressHydrationWarning>
      <body className={inter.className}>
        {/* <Providers>{children}</Providers> */}
        {children}
      </body>
    </html>
  );
}
