'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { ScrollNarrativeSection } from '@/components/motion/ScrollNarrativeSection';

const FeaturedGallery = dynamic(() => import('@/components/FeaturedGallery'), {
    ssr: false,
    loading: () => (
        <div className="min-h-[160px] sm:min-h-[200px] lg:min-h-[240px] rounded-3xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 dark:from-white/10 dark:via-white/6 dark:to-white/8 animate-pulse" />
    ),
});

const AboutSection = dynamic(() => import('@/components/AboutSection'), {
    ssr: false,
    loading: () => (
        <div className="min-h-[160px] sm:min-h-[200px] lg:min-h-[240px] rounded-3xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 dark:from-white/10 dark:via-white/6 dark:to-white/8 animate-pulse" />
    ),
});

/**
 * Gallery + About section with intersection observer deferred loading.
 * This is a below-fold section that loads when the user scrolls near it,
 * or after 3s idle timeout as a fallback.
 */
export default function GalleryAboutSection() {
    const sectionRef = useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const el = sectionRef.current;
        if (!el) return;

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        setIsVisible(true);
                        observer.disconnect();
                    }
                }
            },
            { rootMargin: '400px 0px 400px 0px', threshold: 0.01 }
        );

        observer.observe(el);

        // Fallback: load after idle period even if not scrolled into view
        let cancelIdle: (() => void) | undefined;
        if ('requestIdleCallback' in window) {
            const win = window as Window & {
                requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
                cancelIdleCallback: (id: number) => void;
            };
            const id = win.requestIdleCallback(() => setIsVisible(true), { timeout: 3500 });
            cancelIdle = () => win.cancelIdleCallback(id);
        } else {
            const id = globalThis.setTimeout(() => setIsVisible(true), 2500);
            cancelIdle = () => globalThis.clearTimeout(id);
        }

        return () => {
            observer.disconnect();
            cancelIdle?.();
        };
    }, []);

    return (
        <div ref={sectionRef} data-bp="gallery-about-wrapper" className="min-h-[200px]">
            {isVisible ? (
                <ScrollNarrativeSection
                    narrativeId="gallery-about"
                    depthPlane="midground"
                    revealOffset={30}
                >
                    <section
                        data-bp="gallery-about"
                        className="bg-transparent relative z-10 contain-content"
                        style={{
                            paddingTop: 0,
                            paddingBottom: 0,
                        }}
                    >
                        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[55%_45%] xl:grid-cols-[56%_44%] xl:gap-8 items-stretch">
                                <div className="h-full">
                                    <FeaturedGallery />
                                </div>
                                <div className="h-full">
                                    <AboutSection />
                                </div>
                            </div>
                        </div>
                    </section>
                </ScrollNarrativeSection>
            ) : (
                <section
                    className="bg-transparent relative z-10 contain-content"
                    style={{ paddingTop: 0 }}
                >
                    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[55%_45%] xl:grid-cols-[56%_44%] xl:gap-8">
                            <div className="min-h-[160px] sm:min-h-[200px] lg:min-h-[240px] rounded-3xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 dark:from-white/10 dark:via-white/6 dark:to-white/8 animate-pulse" />
                            <div className="min-h-[160px] sm:min-h-[200px] lg:min-h-[240px] rounded-3xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 dark:from-white/10 dark:via-white/6 dark:to-white/8 animate-pulse" />
                        </div>
                    </div>
                </section>
            )}
        </div>
    );
}
