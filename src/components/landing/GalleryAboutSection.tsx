'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { TeamPhotosCarousel } from '@/components/Hero';
import { ScrollNarrativeSection } from '@/components/motion/ScrollNarrativeSection';
import { FEATURED_GALLERY_FRAME_ASPECT_RATIO } from '@/utils/featuredGallerySettings';

const AboutSection = dynamic(() => import('@/components/AboutSection'), {
    ssr: false,
    loading: () => (
        <div className="min-h-[160px] sm:min-h-[200px] lg:min-h-[240px] rounded-3xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 dark:from-white/10 dark:via-white/6 dark:to-white/8 animate-pulse" />
    ),
});

const FeaturedGallery = dynamic(() => import('@/components/FeaturedGallery'), {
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

    const { i18n } = useTranslation();
    const pathname = usePathname() ?? '/';
    const pathSegments = pathname.split('/').filter(Boolean);
    const resolvedLanguage = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
    const localeFromPath = pathSegments[0] || '';
    const activeLocale = ['pl', 'en', 'de'].includes(localeFromPath)
        ? localeFromPath
        : ['pl', 'en', 'de'].includes(resolvedLanguage)
          ? resolvedLanguage
          : 'pl';
    const localizeHref = useCallback((href: string) => `/${activeLocale}${href}`, [activeLocale]);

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
                            <div className="flex flex-col gap-8 lg:gap-10 items-stretch">
                                <div className="h-full max-w-5xl mx-auto w-full">
                                    <AboutSection />
                                </div>
                                <div
                                    data-bp="about-team-carousel"
                                    className="w-full max-w-5xl mx-auto"
                                >
                                    <TeamPhotosCarousel localizeHref={localizeHref} />
                                </div>
                                <div className="w-full max-w-5xl mx-auto aspect-[16/11] max-h-[78vh]">
                                    <FeaturedGallery />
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
                        <div className="flex flex-col gap-8 lg:gap-10">
                            <div className="min-h-[160px] sm:min-h-[200px] lg:min-h-[240px] rounded-3xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 dark:from-white/10 dark:via-white/6 dark:to-white/8 animate-pulse max-w-5xl mx-auto w-full" />
                            <div
                                aria-hidden="true"
                                className="w-full max-w-5xl mx-auto rounded-3xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 dark:from-white/10 dark:via-white/6 dark:to-white/8 animate-pulse"
                                style={{ aspectRatio: `${FEATURED_GALLERY_FRAME_ASPECT_RATIO}` }}
                            />
                            <div className="min-h-[160px] sm:min-h-[200px] lg:min-h-[240px] rounded-3xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 dark:from-white/10 dark:via-white/6 dark:to-white/8 animate-pulse" />
                        </div>
                    </div>
                </section>
            )}
        </div>
    );
}
