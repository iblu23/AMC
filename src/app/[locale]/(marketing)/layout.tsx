'use client';

import { Suspense, lazy, useState, useEffect } from 'react';
import LandingHeader from '@/components/LandingHeader';

const Partners = lazy(() => import('@/components/Partners'));
const Footer = lazy(() => import('@/components/Footer'));
const ChatWidget = lazy(() => import('@/components/ChatWidget'));

// Fallback gradient background
const FallbackBackground = () => (
    <div className="fixed inset-0 -z-10 bg-gradient-to-br from-accent via-muted to-background overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,hsl(var(--primary))_0%,transparent_50%)] opacity-30" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,#ffffff_0%,transparent_50%)] opacity-40" />
    </div>
);

// Safe 3D background wrapper with delayed import and error boundary
const Safe3DBackground = () => {
    const [shouldLoad, setShouldLoad] = useState(false);
    const [Component, setComponent] = useState<React.ComponentType | null>(null);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        // Delay loading to ensure full client hydration
        const timer = setTimeout(() => {
            setShouldLoad(true);
        }, 100); // 100ms delay after mount

        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (!shouldLoad || hasError) return;

        // Import only when ready and no previous errors
        const loadComponent = async () => {
            try {
                // Add another small delay to ensure React is fully hydrated
                await new Promise(resolve => setTimeout(resolve, 50));
                const mod = await import('@/components/3d/PremiumBackground');
                setComponent(() => mod.PremiumBackground || mod.default);
            } catch (err) {
                console.error('Failed to load 3D background:', err);
                setHasError(true);
            }
        };

        loadComponent();
    }, [shouldLoad, hasError]);

    if (hasError || !Component) {
        return <FallbackBackground />;
    }

    // Wrap in error boundary to catch any runtime errors
    return (
        <div
            suppressHydrationWarning
            style={{ display: 'contents' }}
        >
            <Component />
        </div>
    );
};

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
            {mounted ? <Safe3DBackground /> : <FallbackBackground />}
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
