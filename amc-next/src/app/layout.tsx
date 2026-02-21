import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://artmedicalcenter.pl'),
  title: {
    default: 'Art Medical Center AMC – Chirurgia Plastyczna i Medycyna Estetyczna Szczecin',
    template: '%s | Art Medical Center',
  },
  description:
    'Klinika chirurgii plastycznej i medycyny estetycznej w Szczecinie. Rinoplastyka, powiększanie piersi, liposukcja, lifting twarzy. Zapraszamy pacjentów z całej Europy.',
  keywords: [
    'chirurgia plastyczna Szczecin',
    'medycyna estetyczna',
    'rinoplastyka',
    'powiększanie piersi',
    'Art Medical Center',
  ],
  authors: [{ name: 'Art Medical Center AMC' }],
  robots: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  openGraph: {
    type: 'website',
    locale: 'pl_PL',
    alternateLocale: ['en_US', 'de_DE'],
    siteName: 'Art Medical Center',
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
  themeColor: '#372a6f',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
