'use client';

/**
 * Optimized Marketing Layout — AMC 21-System Mesh TBT Reduction
 *
 * Reduces Total Blocking Time by:
 * 1. Dynamic imports for heavy components (SafePremiumBackground, ChatWidget)
 * 2. HydrationBoundary with requestIdleCallback for non-critical components
 * 3. Deferred loading of three-vendor chunk
 * 4. Staggered hydration to break up main-thread work
 *
 * Target: Reduce 200ms+ long tasks to <50ms chunks
 *
 * @see System 10: Core Web Vitals Optimizer
 */

import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import LandingHeader from '@/components/header/LandingHeaderServer';
import { BrowserEngineGlassManager } from '@/components/performance/BrowserEngineGlassManager';
import { PerformanceBudgetEnforcer } from '@/components/performance/PerformanceBudgetEnforcer';
import { HydrationBoundary } from '@/lib/performance/hydrationStrategy';
import { Providers } from '../../providers';
import MarketingShell from './_shell';

// Performance-guarded styles
import '@/styles/performance-guarded.css';

// ─── DYNAMIC IMPORTS FOR HEAVY COMPONENTS ────────────────────────────────────

// SafePremiumBackground loads three.js — defer until idle
const SafePremiumBackground = dynamic(
    () => import('@/components/SafePremiumBackground').then((m) => m.SafePremiumBackground),
    {
        ssr: false,
        loading: () => null,
    }
);

// IntentPrefetchManager — non-critical, defer until interaction
const IntentPrefetchManager = dynamic(
    () => import('@/components/performance/IntentPrefetchManager').then((m) => m.IntentPrefetchManager),
    {
        ssr: false,
        loading: () => null,
    }
);

// DeferredStylesLoader — lowest priority
const DeferredStylesLoader = dynamic(
    () => import('@/components/performance/DeferredStyles').then((m) => m.DeferredStylesLoader),
    {
        ssr: false,
        loading: () => null,
    }
);

// ─── SKELETON FALLBACKS ─────────────────────────────────────────────────────

function HeaderSkeleton() {
    return (
        <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-transparent">
            <div className="h-full animate-pulse bg-white/5" />
        </header>
    );
}

function ShellSkeleton({ year }: { year: number }) {
    return (
        <footer className="relative z-10 mt-auto">
            <div className="h-64 animate-pulse bg-muted/20" />
        </footer>
    );
}

// ─── MAIN LAYOUT COMPONENT ─────────────────────────────────────────────────

interface MarketingLayoutProps {
    children: React.ReactNode;
    modal: React.ReactNode;
}

export default function MarketingLayoutOptimized({
    children,
    modal,
}: MarketingLayoutProps) {
    const currentYear = new Date().getFullYear();

    return (
        <Providers enableQueryClient={true}>
            <div className="relative isolate min-h-screen bg-transparent text-foreground selection:bg-primary/20 selection:text-primary transition-colors duration-300">
                {/*
                    TIER 1: Critical performance monitoring (immediate)
                    These must hydrate immediately for budget enforcement
                */}
                <PerformanceBudgetEnforcer />
                <BrowserEngineGlassManager />

                {/*
                    TIER 2: Visual background (requestIdleCallback)
                    SafePremiumBackground loads three.js chunk — defer until main thread idle
                    Target: <50ms execution chunks
                */}
                <HydrationBoundary
                    trigger="idle"
                    fallback={null}
                    timeout={3000}
                >
                    <SafePremiumBackground />
                </HydrationBoundary>

                {/*
                    TIER 3: Main content (immediate)
                    Header and main content hydrate immediately for LCP
                */}
                <div className="relative z-10">
                    <Suspense fallback={<HeaderSkeleton />}>
                        <LandingHeader />
                    </Suspense>

                    <main
                        id="main-content"
                        tabIndex={-1}
                        className="relative z-10"
                    >
                        {children}
                    </main>

                    {modal}

                    <Suspense fallback={<ShellSkeleton year={currentYear} />}>
                        <MarketingShell year={currentYear} />
                    </Suspense>
                </div>

                {/*
                    TIER 4: Non-critical utilities (staggered)
                    IntentPrefetchManager and DeferredStylesLoader hydrate
                    after all other work is complete
                */}
                <HydrationBoundary
                    trigger="idle"
                    fallback={null}
                    timeout={5000}
                >
                    <IntentPrefetchManager />
                </HydrationBoundary>

                <HydrationBoundary
                    trigger="visible"
                    fallback={null}
                    timeout={10000}
                >
                    <DeferredStylesLoader />
                </HydrationBoundary>
            </div>
        </Providers>
    );
}
