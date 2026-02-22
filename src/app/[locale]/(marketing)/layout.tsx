'use client';

import { Suspense, useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import LandingHeader from '@/components/LandingHeader';

const Partners = dynamic(() => import('@/components/Partners'), { ssr: false });
const Footer = dynamic(() => import('@/components/Footer'), { ssr: false });
const ChatWidget = dynamic(() => import('@/components/ChatWidget'), { ssr: false });

// PremiumBackground must be client-only (uses Three.js/React reconciler)
const PremiumBackground = dynamic(() => import('@/components/3d/PremiumBackground').then(mod => mod.PremiumBackground || mod.default), {
    ssr: false,
    loading: () => <FallbackBackground />
});

// Fallback gradient background
const FallbackBackground = () => (
    <div className="fixed inset-0 -z-10 bg-gradient-to-br from-accent via-muted to-background overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,hsl(var(--primary))_0%,transparent_50%)] opacity-30" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,#ffffff_0%,transparent_50%)] opacity-40" />
    </div>
);

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    return (
        <div className="min-h-screen bg-transparent text-foreground selection:bg-primary/20 selection:text-primary transition-colors duration-300 relative">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-6 focus:py-3 focus:bg-primary focus:text-white focus:rounded-full focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
            >
                Skip to main content
            </a>
            {mounted ? <PremiumBackground /> : <FallbackBackground />}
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
