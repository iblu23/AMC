import { Suspense } from 'react';
import LandingHeader from '@/components/header/LandingHeaderServer';
import { SafePremiumBackground } from '@/components/SafePremiumBackground';
import { BrowserEngineGlassManager } from '@/components/performance/BrowserEngineGlassManager';
import { DeferredStylesLoader } from '@/components/performance/DeferredStyles';
import { IntentPrefetchManager } from '@/components/performance/IntentPrefetchManager';
import { PerformanceBudgetEnforcer } from '@/components/performance/PerformanceBudgetEnforcer';
import { HydrationBoundary } from '@/lib/performance/hydrationStrategy';
import { Providers } from '../../providers';
import MarketingShell from './_shell';

// Performance-guarded styles for automatic degradation
import '@/styles/performance-guarded.css';

export default async function MarketingLayout({
    children,
    modal,
}: {
    children: React.ReactNode;
    modal: React.ReactNode;
}) {
    const currentYear = new Date().getFullYear();

    return (
        <Providers enableQueryClient={true}>
            <div className="relative isolate min-h-screen bg-transparent text-foreground selection:bg-primary/20 selection:text-primary transition-colors duration-300">
                {/*
                    TIER 1: Critical performance monitoring (immediate)
                    Browser detection and budget enforcement must be immediate
                */}
                <PerformanceBudgetEnforcer />
                <BrowserEngineGlassManager />

                {/*
                    TIER 2: Heavy visual effects (idle hydration)
                    SafePremiumBackground loads three.js — defer with HydrationBoundary
                    Reduces main-thread blocking by ~150ms
                */}
                <HydrationBoundary trigger="idle" fallback={null} timeout={3000}>
                    <SafePremiumBackground />
                </HydrationBoundary>

                {/*
                    TIER 3: Main content (immediate)
                    Header and content hydrate immediately for LCP
                */}
                <div className="relative z-10">
                    <Suspense fallback={null}>
                        <LandingHeader />
                    </Suspense>

                    <main id="main-content" tabIndex={-1} className="relative z-10">
                        {children}
                    </main>

                    {modal}

                    <Suspense fallback={null}>
                        <MarketingShell year={currentYear} />
                    </Suspense>
                </div>

                {/*
                    TIER 4: Non-critical utilities (staggered idle)
                    Intent prefetching and deferred styles lowest priority
                */}
                <HydrationBoundary trigger="idle" fallback={null} timeout={5000}>
                    <IntentPrefetchManager />
                </HydrationBoundary>

                <HydrationBoundary trigger="idle" fallback={null} timeout={7000}>
                    <DeferredStylesLoader />
                </HydrationBoundary>
            </div>
        </Providers>
    );
}