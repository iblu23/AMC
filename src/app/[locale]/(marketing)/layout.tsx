'use client';

import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useTranslation } from 'react-i18next';
import LandingHeader from '@/components/LandingHeader';
import { SafePremiumBackground } from '@/components/SafePremiumBackground';

const Partners = dynamic(() => import('@/components/Partners'), {
    ssr: false,
    loading: () => null,
});

const Footer = dynamic(() => import('@/components/Footer'), {
    ssr: false,
    loading: () => null,
});

const ChatWidget = dynamic(() => import('@/components/ChatWidget'), {
    ssr: false,
    loading: () => null,
});

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
    const { t } = useTranslation();

    return (
        <div className="min-h-screen bg-transparent text-foreground selection:bg-primary/20 selection:text-primary transition-colors duration-300 relative">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-6 focus:py-3 focus:bg-primary focus:text-white focus:rounded-full focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
            >
                {t('a11y.skipToMain')}
            </a>
            <SafePremiumBackground />
            <LandingHeader />
            <main id="main-content" tabIndex={-1} className="relative z-10">
                {children}
            </main>
            <Suspense fallback={null}>
                <Partners />
            </Suspense>
            <Suspense fallback={null}>
                <Footer />
            </Suspense>
            <Suspense fallback={null}>
                <ChatWidget />
            </Suspense>
        </div>
    );
}
