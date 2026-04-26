'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import type { PartnerLogoData } from '@/components/PartnersClient';

type IdleCapableGlobal = typeof globalThis & {
    requestIdleCallback?: (callback: IdleRequestCallback, options?: IdleRequestOptions) => number;
    cancelIdleCallback?: (handle: number) => void;
};

const GalleryAboutSection = dynamic(() => import('@/components/landing/GalleryAboutSection'), {
    ssr: false,
    loading: () => (
        <section className="bg-transparent relative z-10 contain-content" style={{ paddingTop: 0 }}>
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                <div className="flex flex-col gap-8 lg:gap-10">
                    <div className="min-h-[160px] sm:min-h-[200px] lg:min-h-[240px] rounded-3xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 animate-pulse" />
                    <div className="min-h-[160px] sm:min-h-[200px] lg:min-h-[240px] rounded-3xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 animate-pulse" />
                </div>
            </div>
        </section>
    ),
});

const PartnersClient = dynamic(() => import('@/components/PartnersClient'), {
    ssr: false,
    loading: () => (
        <section className="py-0 relative overflow-hidden" aria-label="Loading partners section">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8 relative z-10">
                <div className="h-[180px] rounded-[2rem] bg-gradient-to-br from-white/35 via-white/22 to-white/30 animate-pulse mb-12" />
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                    <div className="h-24 rounded-2xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 animate-pulse" />
                    <div className="h-24 rounded-2xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 animate-pulse" />
                    <div className="h-24 rounded-2xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 animate-pulse" />
                    <div className="h-24 rounded-2xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 animate-pulse" />
                </div>
            </div>
        </section>
    ),
});

export type HomeMarketingBelowHeroProps = {
    /** Server-composed featured/news/testimonials; must not be imported here (uses `next/headers`). */
    children?: ReactNode;
    partnerLogos: PartnerLogoData[];
    partnerCopy: {
        label: string;
        title: string;
        description: string;
    };
};

/**
 * Single below-the-fold client boundary for the marketing homepage.
 * Bundles gallery + partners in one async chunk so shared modules (motion
 * primitives, framer-motion, scroll narrative) are not duplicated across
 * multiple `next/dynamic` graphs. Deferred server sections are passed as
 * `children` from the App Router page so they stay in the server graph.
 */
export default function HomeMarketingBelowHero({
    children,
    partnerLogos,
    partnerCopy,
}: HomeMarketingBelowHeroProps) {
    const [shouldMountDeferred, setShouldMountDeferred] = useState(false);
    const mountTriggerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        let settled = false;
        const activate = () => {
            if (settled) return;
            settled = true;
            setShouldMountDeferred(true);
            cleanup();
        };
        const idleGlobal = globalThis as IdleCapableGlobal;
        const triggerNode = mountTriggerRef.current;

        let idleId: number | undefined;
        let timeoutId: ReturnType<typeof setTimeout> | undefined;
        let observer: IntersectionObserver | undefined;

        const cleanup = () => {
            window.removeEventListener('pointerdown', activate);
            window.removeEventListener('keydown', activate);
            if (observer) observer.disconnect();
            if (typeof idleId === 'number' && typeof idleGlobal.cancelIdleCallback === 'function') {
                idleGlobal.cancelIdleCallback(idleId);
            }
            if (timeoutId) clearTimeout(timeoutId);
        };

        // Promote below-the-fold chunks only on explicit intent.
        window.addEventListener('pointerdown', activate, { once: true, passive: true });
        window.addEventListener('keydown', activate, { once: true });

        // Or when the user is near this region.
        if (triggerNode && typeof IntersectionObserver !== 'undefined') {
            observer = new IntersectionObserver(
                (entries) => {
                    if (entries[0]?.isIntersecting) {
                        activate();
                    }
                },
                { rootMargin: '140px 0px 140px 0px', threshold: 0.01 }
            );
            observer.observe(triggerNode);
        } else if (typeof idleGlobal.requestIdleCallback === 'function') {
            // Fallback for older browsers: don't compete with first-view rendering.
            idleId = idleGlobal.requestIdleCallback(activate, { timeout: 12000 });
        } else {
            timeoutId = globalThis.setTimeout(activate, 12000);
        }

        return cleanup;
    }, []);

    return (
        <>
            <div ref={mountTriggerRef} aria-hidden className="h-px w-full pointer-events-none" />
            <div className="content-defer">{shouldMountDeferred ? <GalleryAboutSection /> : null}</div>
            {children}
            <div className="content-defer-sm">
                {shouldMountDeferred ? (
                    <PartnersClient partnerLogos={partnerLogos} copy={partnerCopy} />
                ) : null}
            </div>
        </>
    );
}
