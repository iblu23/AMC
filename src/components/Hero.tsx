'use client';

// framer-motion intentionally removed from this module.
// All entry animations (TeamPhotosCarousel, slide transitions) are driven by
// CSS keyframes defined in src/styles/components.css — zero hydration overhead.

import { memo, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { usePathname } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useSectionPhotos } from '../hooks/useGallerySections';
import { useGalleryPerformance } from '../hooks/useGalleryPerformance';
import { useResponsive } from '../hooks/useResponsive';
import FacialSilhouette from './FacialSilhouette';
import FuturisticHeroPanel from './FuturisticHeroPanel';
import {
    buildOptimizedImageUrl,
    buildOptimizedSrcSet,
    normalizeImageSource,
} from '../utils/responsiveImageUrl';
import {
    FEATURED_GALLERY_BACKGROUND_TRANSFORM,
    FEATURED_GALLERY_FRAME_ASPECT_RATIO,
    FEATURED_GALLERY_IMAGE_SIZES,
    FEATURED_GALLERY_IMAGE_WIDTHS,
    FEATURED_GALLERY_TRANSFORM,
} from '../utils/featuredGallerySettings';

// All @keyframes (teamGalleryShimmer, amcCarouselFadeIn, amcSlideFadeIn) live in
// src/styles/components.css — no runtime document.createElement('style') needed.

/* ─── Team Gallery design tokens ──────────────────────────────────────────── */
const TEAM_GALLERY_BORDER_GRAD =
    'linear-gradient(148deg, rgba(91,59,74,0.5) 0%, rgba(119,82,98,0.5) 18%, rgba(151,124,137,0.5) 38%, rgba(174,145,157,0.5) 52%, rgba(151,124,137,0.5) 66%, rgba(119,82,98,0.5) 82%, rgba(63,33,46,0.5) 100%)';
const TEAM_GALLERY_LINE_GRAD =
    'linear-gradient(90deg, transparent 0%, rgba(174,145,157,0.45) 12%, rgba(151,124,137,0.45) 40%, rgba(119,82,98,0.45) 60%, rgba(91,59,74,0.45) 84%, transparent 100%)';

interface TeamPhotosCarouselProps {
    localizeHref: (href: string) => string;
}

export const TeamPhotosCarousel = memo(({ localizeHref }: TeamPhotosCarouselProps) => {
    const { t } = useTranslation();
    const { photos, loading } = useSectionPhotos('home_team');
    const galleryConfig = useGalleryPerformance();
    const { isMobile } = useResponsive();
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isInteracting, setIsInteracting] = useState(false);

    const visiblePhotos = photos.slice(0, galleryConfig.maxVisibleImages);

    const showNext = useCallback(() => {
        setCurrentIndex((prev) => (prev + 1) % photos.length);
    }, [photos.length]);

    const showPrev = useCallback(() => {
        setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
    }, [photos.length]);

    // On low-power devices (useCssAnimations=true) auto-advance is skipped to
    // preserve battery; the user can still navigate manually via arrows/dots.
    useEffect(() => {
        if (galleryConfig.useCssAnimations) return;
        if (visiblePhotos.length <= 1) return;
        if (isInteracting) return;
        const interval = setInterval(showNext, isMobile ? 6500 : 5000);
        return () => clearInterval(interval);
    }, [visiblePhotos.length, galleryConfig.useCssAnimations, showNext, isInteracting, isMobile]);

    if (loading || !galleryConfig.shouldShowCarousel || visiblePhotos.length === 0) {
        return null;
    }

    const safeIndex = Math.min(currentIndex, visiblePhotos.length - 1);
    const activePhoto = visiblePhotos[safeIndex];
    if (!activePhoto) return null;

    const activeSource = normalizeImageSource(activePhoto.url);
    const activeAlt = activePhoto.alt_text || t('home.team.altText');
    const activeWidth = activePhoto.width ?? 1200;
    const activeHeight = activePhoto.height ?? 630;
    const shouldPrioritizeImage = galleryConfig.loadingStrategy === 'eager' && !isMobile;
    const imageLoadingMode: 'eager' | 'lazy' = shouldPrioritizeImage ? 'eager' : 'lazy';
    const imageFetchPriority: 'high' | 'auto' = shouldPrioritizeImage ? 'high' : 'auto';
    const galleryImageWidths = [...FEATURED_GALLERY_IMAGE_WIDTHS];

    const backgroundImageSrc = buildOptimizedImageUrl(
        activeSource,
        960,
        'webp',
        35,
        FEATURED_GALLERY_BACKGROUND_TRANSFORM
    );

    // On high-power devices apply the CSS slide-fade; on low-power devices omit
    // the animation class for an instant switch (preserves battery/CPU budget).
    const slideAnimClass = galleryConfig.useCssAnimations ? '' : 'amc-slide-fadein';

    return (
        // amc-carousel-fadein: fade + translateY entry defined in components.css.
        // Replaces the previous framer-motion whileInView motion.div.
        <div className="mt-10 sm:mt-12 w-full amc-carousel-fadein">
            {/* Section label with flanking plum decorative lines */}
            <div className="flex items-center justify-center gap-3 mb-5 sm:mb-6">
                <div
                    className="h-px flex-1 max-w-[72px]"
                    style={{ background: TEAM_GALLERY_LINE_GRAD }}
                />
                <p
                    className="text-xs uppercase font-medium"
                    style={{ letterSpacing: '0.22em', color: 'rgba(46, 25, 43, 0.55)' }}
                >
                    {t('home.team.label')}
                </p>
                <div
                    className="h-px flex-1 max-w-[72px]"
                    style={{ background: TEAM_GALLERY_LINE_GRAD }}
                />
            </div>

            {/* Outer frame */}
            <div
                className="relative"
                onMouseEnter={() => setIsInteracting(true)}
                onMouseLeave={() => setIsInteracting(false)}
                onFocusCapture={() => setIsInteracting(true)}
                onBlurCapture={() => setIsInteracting(false)}
                onTouchStart={() => setIsInteracting(true)}
                onTouchEnd={() => setIsInteracting(false)}
            >
                {/* Layer 0: Ambient halo */}
                <div
                    aria-hidden
                    className="absolute -inset-8 rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem] blur-3xl pointer-events-none opacity-40"
                    style={{
                        background:
                            'radial-gradient(120% 95% at 6% 12%, rgba(174,145,157,0.24) 0%, rgba(206,163,120,0.14) 44%, rgba(255,255,255,0.06) 100%)',
                    }}
                />

                {/* Layer 1: Brand border stroke */}
                <div className="absolute inset-0 rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem] -z-10 pointer-events-none p-px">
                    <div
                        className="h-full w-full rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem]"
                        style={{ background: TEAM_GALLERY_BORDER_GRAD }}
                    />
                </div>

                {/* Layer 2: Main glass panel */}
                <div
                    className="relative w-full overflow-hidden rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem] bg-[linear-gradient(160deg,rgba(255,253,250,0.78)_0%,rgba(252,248,242,0.72)_45%,rgba(250,245,238,0.66)_100%)] backdrop-blur-[22px] shadow-[0_24px_72px_rgba(46,25,43,0.16)] border border-[rgba(206,163,120,0.24)]"
                    style={{ aspectRatio: FEATURED_GALLERY_FRAME_ASPECT_RATIO.toString() }}
                >
                    {/* Blurred background fill */}
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 scale-[1.08] opacity-45"
                        style={{
                            backgroundImage: `url("${backgroundImageSrc}")`,
                            backgroundPosition: 'center center',
                            backgroundRepeat: 'no-repeat',
                            backgroundSize: 'cover',
                            filter: 'blur(26px)',
                        }}
                    />

                    {/* Glass shimmer — animation via .amc-team-shimmer in components.css */}
                    <div
                        aria-hidden
                        className="absolute inset-0 pointer-events-none z-20 overflow-hidden rounded-[2rem]"
                    >
                        <div
                            className="amc-team-shimmer absolute inset-0"
                            style={{
                                background:
                                    'linear-gradient(120deg, transparent 20%, rgba(206,163,120,0.2) 38%, rgba(255,253,250,0.44) 44%, rgba(206,163,120,0.24) 50%, transparent 64%)',
                                backgroundSize: '200% 100%',
                                opacity: 0.28,
                            }}
                        />
                    </div>

                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/28 pointer-events-none z-10" />
                    <div className="absolute inset-0 rounded-[2rem] sm:rounded-[2.4rem] lg:rounded-[2.8rem] bg-gradient-to-tr from-white/20 via-transparent to-white/5 pointer-events-none z-10" />

                    {/* Image content */}
                    <div className="absolute inset-0 z-[1] flex items-center justify-center p-2.5 sm:p-3.5 lg:p-4">
                        <div className="relative h-full w-full overflow-hidden rounded-[1.75rem] sm:rounded-[2rem] lg:rounded-[2.2rem] border border-white/25 bg-gradient-to-br from-white/20 via-white/10 to-black/12 text-left shadow-[0_28px_80px_rgba(46,25,43,0.22)]">
                            <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-transparent via-transparent to-black/24" />

                            {/*
                              Slide transition — pure CSS.
                              key={currentIndex} causes React to remount the div on each
                              slide change, re-triggering the CSS entry animation.
                              amc-slide-fadein → amcSlideFadeIn keyframe in components.css.
                              Replaces the previous AnimatePresence + motion.div approach.
                            */}
                            <div
                                key={currentIndex}
                                className={`w-full h-full absolute inset-0 ${slideAnimClass}`}
                            >
                                <picture className="block h-full w-full overflow-hidden rounded-[1.75rem] sm:rounded-[2rem] lg:rounded-[2.2rem]">
                                    <source
                                        type="image/avif"
                                        srcSet={buildOptimizedSrcSet(
                                            activeSource,
                                            galleryImageWidths,
                                            'avif',
                                            undefined,
                                            FEATURED_GALLERY_TRANSFORM
                                        )}
                                        sizes={FEATURED_GALLERY_IMAGE_SIZES}
                                    />
                                    <source
                                        type="image/webp"
                                        srcSet={buildOptimizedSrcSet(
                                            activeSource,
                                            galleryImageWidths,
                                            'webp',
                                            undefined,
                                            FEATURED_GALLERY_TRANSFORM
                                        )}
                                        sizes={FEATURED_GALLERY_IMAGE_SIZES}
                                    />
                                    <img
                                        src={buildOptimizedImageUrl(
                                            activeSource,
                                            1600,
                                            'jpeg',
                                            82,
                                            FEATURED_GALLERY_TRANSFORM
                                        )}
                                        alt={activeAlt}
                                        className="w-full h-full object-cover absolute inset-0"
                                        loading={imageLoadingMode}
                                        fetchPriority={imageFetchPriority}
                                        decoding="async"
                                        width={activeWidth}
                                        height={activeHeight}
                                        style={{ objectPosition: 'center center' }}
                                    />
                                </picture>
                            </div>

                            <div
                                aria-hidden
                                className="absolute inset-0 rounded-[1.75rem] sm:rounded-[2rem] lg:rounded-[2.2rem] pointer-events-none z-[2]"
                                style={{ boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.12)' }}
                            />
                        </div>
                    </div>

                    {/* Navigation arrows */}
                    {photos.length > 1 && (
                        <div className="absolute inset-0 z-40 pointer-events-none">
                            <div className="absolute left-4 sm:left-5 inset-y-0 flex items-center">
                                <button
                                    onClick={showPrev}
                                    className="pointer-events-auto p-2.5 sm:p-3 rounded-full backdrop-blur-md border border-white/25 text-white transition-all duration-200 hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none active:scale-95"
                                    style={{ background: 'rgba(0,0,0,0.2)' }}
                                    aria-label={t('a11y.previous', 'Poprzednie')}
                                >
                                    <ChevronLeft size={20} />
                                </button>
                            </div>
                            <div className="absolute right-4 sm:right-5 inset-y-0 flex items-center">
                                <button
                                    onClick={showNext}
                                    className="pointer-events-auto p-2.5 sm:p-3 rounded-full backdrop-blur-md border border-white/25 text-white transition-all duration-200 hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none active:scale-95"
                                    style={{ background: 'rgba(0,0,0,0.2)' }}
                                    aria-label={t('a11y.next', 'Następne')}
                                >
                                    <ChevronRight size={20} />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Bottom bar: slide indicators + CTA */}
                    <div className="absolute inset-x-0 bottom-0 z-40 px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between">
                        <div className="w-20 sm:w-28" aria-hidden />
                        {photos.length > 1 && photos.length <= 10 ? (
                            <div
                                className="flex gap-2 px-3 py-1.5 rounded-full"
                                role="tablist"
                                aria-label={t('a11y.slideNav', 'Nawigacja slajdów')}
                                style={{
                                    background: 'rgba(0,0,0,0.28)',
                                    backdropFilter: 'blur(8px)',
                                    WebkitBackdropFilter: 'blur(8px)',
                                }}
                            >
                                {photos.map((_, i) => (
                                    <button
                                        key={i}
                                        role="tab"
                                        onClick={() => setCurrentIndex(i)}
                                        aria-selected={i === currentIndex}
                                        aria-label={t('a11y.slide', {
                                            defaultValue: 'Slajd {{index}}',
                                            index: i + 1,
                                        })}
                                        className={`rounded-full transition-all duration-300 focus-visible:ring-1 focus-visible:ring-white/60 focus-visible:outline-none ${
                                            i === currentIndex
                                                ? 'bg-white w-5 h-2'
                                                : 'bg-white/45 hover:bg-white/70 w-2 h-2'
                                        }`}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div aria-hidden />
                        )}
                        <a
                            href={localizeHref('/zespol')}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium uppercase backdrop-blur-md border border-white/25 text-white transition-all duration-200 hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
                            style={{
                                letterSpacing: '0.12em',
                                background: 'rgba(0,0,0,0.2)',
                            }}
                        >
                            {t('home.team.ctaLabel', 'Meet the Team')}
                            <ChevronRight size={12} />
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
});
TeamPhotosCarousel.displayName = 'TeamPhotosCarousel';

// ─── Hero ─────────────────────────────────────────────────────────────────────
const Hero = memo(() => {
    const { t, i18n } = useTranslation();
    const pathname = usePathname() ?? '/';
    const pathSegments = pathname.split('/').filter(Boolean);
    const resolvedLanguage = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
    const localeFromPath = pathSegments[0] || '';
    const activeLocale = ['pl', 'en', 'de'].includes(localeFromPath)
        ? localeFromPath
        : ['pl', 'en', 'de'].includes(resolvedLanguage)
          ? resolvedLanguage
          : 'pl';
    const localePrefix = `/${activeLocale}`;
    const localizeHref = useCallback((href: string) => `${localePrefix}${href}`, [localePrefix]);

    const headlineLine2 = t('hero.headline.line2', '').trim();

    // ── FacialSilhouette deferral ─────────────────────────────────────────────
    // Mount the decorative overlay only after the first paint so it never
    // competes with LCP rendering. requestAnimationFrame fires after the browser
    // has committed the current frame to screen.
    const [showFacialSilhouette, setShowFacialSilhouette] = useState(false);
    useEffect(() => {
        const rafId = requestAnimationFrame(() => setShowFacialSilhouette(true));
        return () => cancelAnimationFrame(rafId);
    }, []);

    return (
        <section
            id="start"
            data-bp="hero"
            className="relative isolate min-h-screen flex items-center justify-center pt-32 pb-0 overflow-hidden"
        >
            {/* Background Layer Group - Z-0 */}
            <div
                className="absolute inset-0 z-0 pointer-events-none"
                style={{
                    maskImage: 'linear-gradient(to bottom, black 85%, transparent 100%)',
                    WebkitMaskImage: 'linear-gradient(to bottom, black 85%, transparent 100%)',
                }}
            >
                {/* Base gradient */}
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-100/40 via-transparent to-transparent dark:from-purple-900/20" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-amber-50/50 via-transparent to-transparent dark:from-amber-900/10" />

                {/* Facial Silhouette — deferred behind rAF to avoid competing with LCP.
                    Already lazy-loads its SVG internally via React.lazy + Suspense.     */}
                {showFacialSilhouette && <FacialSilhouette className="z-10" />}

                {/* Vignette & atmosphere */}
                <div className="absolute inset-0 bg-gradient-to-b from-white/42 via-transparent to-white/48 dark:from-black/52 dark:to-black/56 pointer-events-none" />
            </div>

            {/* Content Layer - Z-20 */}
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 relative z-20 pointer-events-auto">
                <div className="text-center">
                    <FuturisticHeroPanel
                        headlineLine1Start={t('hero.headline.line1Start')}
                        headlineHighlight={t('hero.headline.highlight')}
                        headlineLine2={headlineLine2}
                        description={t('hero.description')}
                        primaryCta={t('hero.primaryCta')}
                        secondaryCta={t('hero.secondaryCta')}
                        localizeHref={localizeHref}
                    />

                </div>
            </div>
        </section>
    );
});

Hero.displayName = 'Hero';

export default Hero;
