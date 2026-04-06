'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { memo, useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { usePathname } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { usePerformanceMode } from '../hooks/useReducedMotion';
import { useSectionPhotos } from '../hooks/useGallerySections';
import FacialSilhouette from './FacialSilhouette';
import FuturisticHeroPanel from './FuturisticHeroPanel';
import {
    buildOptimizedImageUrl,
    buildOptimizedSrcSet,
    getDeviceMediaProfile,
    type DeviceMediaClass,
    normalizeImageSource,
} from '../utils/responsiveImageUrl';
import {
    isAndroid,
    isIOS,
    isTablet,
    isIPad,
    isHighDPI,
    TABLET_BREAKPOINT,
    BREAKPOINTS,
} from '@/utils/browserDetection';

function resolveDeviceMediaClass(): DeviceMediaClass {
    if (typeof window === 'undefined') return 'desktop';

    const tablet = isTablet() || isIPad();
    const retina = isHighDPI();
    const ios = isIOS();
    const android = isAndroid();
    const width = window.innerWidth;

    if (ios && width <= BREAKPOINTS.MD) return 'iphone';
    if (tablet && retina) return 'tablet-retina';
    if (tablet || (width >= TABLET_BREAKPOINT && width <= BREAKPOINTS.XL)) return 'tablet';
    if (android && retina && width >= BREAKPOINTS.MD) return 'android-flagship';
    if (android) return 'android-mid';
    return 'desktop';
}

/* ─── Team Gallery design tokens (aligned with FuturisticHeroPanel / AboutSection) ─── */
const TEAM_GALLERY_BORDER_GRAD =
    'linear-gradient(148deg, rgba(91,59,74,0.5) 0%, rgba(119,82,98,0.5) 18%, rgba(151,124,137,0.5) 38%, rgba(174,145,157,0.5) 52%, rgba(151,124,137,0.5) 66%, rgba(119,82,98,0.5) 82%, rgba(63,33,46,0.5) 100%)';
const TEAM_GALLERY_LINE_GRAD =
    'linear-gradient(90deg, transparent 0%, rgba(174,145,157,0.45) 12%, rgba(151,124,137,0.45) 40%, rgba(119,82,98,0.45) 60%, rgba(91,59,74,0.45) 84%, transparent 100%)';

interface TeamPhotosCarouselProps {
    localizeHref: (href: string) => string;
}

const TeamPhotosCarousel = memo(({ localizeHref }: TeamPhotosCarouselProps) => {
    const { t } = useTranslation();
    const { photos, loading } = useSectionPhotos('home_team');
    const { shouldReduceAnimations, isMobile, isLowPower } = usePerformanceMode();
    const [currentIndex, setCurrentIndex] = useState(0);
    const [deviceMediaClass, setDeviceMediaClass] = useState<DeviceMediaClass>('desktop');
    const [isInteracting, setIsInteracting] = useState(false);

    const showNext = useCallback(() => {
        setCurrentIndex((prev) => (prev + 1) % photos.length);
    }, [photos.length]);

    const showPrev = useCallback(() => {
        setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
    }, [photos.length]);

    useEffect(() => {
        if (shouldReduceAnimations) return;
        if (isLowPower) return;
        if (photos.length <= 1) return;
        if (isInteracting) return;
        const interval = setInterval(showNext, isMobile ? 6500 : 5000);
        return () => clearInterval(interval);
    }, [photos.length, shouldReduceAnimations, showNext, isInteracting, isMobile, isLowPower]);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const refresh = () => setDeviceMediaClass(resolveDeviceMediaClass());
        refresh();

        window.addEventListener('resize', refresh, { passive: true });
        window.addEventListener('orientationchange', refresh, { passive: true });

        return () => {
            window.removeEventListener('resize', refresh);
            window.removeEventListener('orientationchange', refresh);
        };
    }, []);

    if (loading || photos.length === 0) return null;

    const activePhoto = photos[currentIndex];
    const activeSource = normalizeImageSource(activePhoto.url);
    const activeAlt = activePhoto.alt_text || t('home.team.altText');
    const activeWidth = activePhoto.width ?? 1200;
    const activeHeight = activePhoto.height ?? 630;
    const mediaProfile = getDeviceMediaProfile(deviceMediaClass);
    const shouldPrioritizeImage = !isMobile && !isLowPower;
    const imageLoadingMode: 'eager' | 'lazy' = shouldPrioritizeImage ? 'eager' : 'lazy';
    const imageFetchPriority: 'high' | 'auto' = shouldPrioritizeImage ? 'high' : 'auto';

    return (
        <motion.div
            initial={shouldReduceAnimations ? false : { opacity: 0, y: 30 }}
            whileInView={shouldReduceAnimations ? undefined : { opacity: 1, y: 0 }}
            viewport={shouldReduceAnimations ? undefined : { once: true }}
            transition={
                shouldReduceAnimations ? undefined : { duration: 0.8, delay: 0.5, ease: 'easeOut' }
            }
            className="mt-10 sm:mt-12 w-full"
        >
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

            {/* Outer frame with ambient glow and gradient border */}
            <div
                className="relative"
                onMouseEnter={() => setIsInteracting(true)}
                onMouseLeave={() => setIsInteracting(false)}
                onFocusCapture={() => setIsInteracting(true)}
                onBlurCapture={() => setIsInteracting(false)}
                onTouchStart={() => setIsInteracting(true)}
                onTouchEnd={() => setIsInteracting(false)}
            >
                {/* Layer 0: Ambient glow */}
                <div
                    aria-hidden
                    className="absolute -inset-6 rounded-[3rem] blur-3xl pointer-events-none transition-opacity duration-700"
                    style={{
                        background:
                            'linear-gradient(135deg, rgba(139,92,246,0.1) 0%, rgba(206,162,119,0.08) 50%, rgba(255,255,255,0.05) 100%)',
                        opacity: isInteracting ? 0.45 : 0.2,
                    }}
                />

                {/* Layer 1: Gradient border mask frame (2 px) */}
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 z-10"
                    style={{
                        borderRadius: '2rem',
                        padding: '2px',
                        background: TEAM_GALLERY_BORDER_GRAD,
                        WebkitMask:
                            'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                        WebkitMaskComposite: 'xor',
                        maskComposite: 'exclude',
                    }}
                />

                {/* Layer 2: Main image panel — ~30% taller than legacy (16/8.4 → 16/11) */}
                <div
                    className="relative rounded-[2rem] overflow-hidden"
                    style={{
                        aspectRatio: '16 / 11',
                        backdropFilter: 'blur(4px)',
                        WebkitBackdropFilter: 'blur(4px)',
                        boxShadow: isInteracting
                            ? '0 32px 64px -16px rgba(0,0,0,0.28), 0 16px 32px -8px rgba(0,0,0,0.14), inset 0 1px 0 rgba(255,255,255,0.45)'
                            : '0 20px 48px -12px rgba(0,0,0,0.22), inset 0 1px 0 rgba(255,255,255,0.35)',
                        transition: 'box-shadow 0.5s ease',
                    }}
                >
                    {/* Glass shimmer */}
                    <div
                        aria-hidden
                        className="absolute inset-0 pointer-events-none z-20 overflow-hidden rounded-[2rem]"
                    >
                        <div
                            className="absolute inset-0 opacity-[0.03]"
                            style={{
                                background:
                                    'linear-gradient(120deg, transparent 20%, rgba(206,163,120,0.4) 36%, rgba(255,253,250,0.6) 42%, rgba(206,163,120,0.4) 48%, transparent 64%)',
                                backgroundSize: '200% 100%',
                                animation: shouldReduceAnimations
                                    ? 'none'
                                    : 'teamGalleryShimmer 8s ease-in-out infinite',
                            }}
                        />
                        <style>{`
                            @keyframes teamGalleryShimmer {
                                0%, 100% { background-position: 200% center; }
                                50%      { background-position: -200% center; }
                            }
                        `}</style>
                    </div>

                    {/* Image content */}
                    {shouldReduceAnimations ? (
                        <div className="w-full h-full absolute inset-0">
                            <picture>
                                <source
                                    type="image/avif"
                                    srcSet={buildOptimizedSrcSet(
                                        activeSource,
                                        mediaProfile.widths,
                                        'avif',
                                        mediaProfile.quality.avif
                                    )}
                                    sizes={mediaProfile.sizes}
                                />
                                <source
                                    type="image/webp"
                                    srcSet={buildOptimizedSrcSet(
                                        activeSource,
                                        mediaProfile.widths,
                                        'webp',
                                        mediaProfile.quality.webp
                                    )}
                                    sizes={mediaProfile.sizes}
                                />
                                <img
                                    src={buildOptimizedImageUrl(
                                        activeSource,
                                        1280,
                                        'jpeg',
                                        mediaProfile.quality.jpeg
                                    )}
                                    alt={activeAlt}
                                    className="w-full h-full object-cover absolute inset-0"
                                    loading={imageLoadingMode}
                                    fetchPriority={imageFetchPriority}
                                    decoding="async"
                                    width={activeWidth}
                                    height={activeHeight}
                                />
                            </picture>
                        </div>
                    ) : (
                        <AnimatePresence>
                            <motion.div
                                key={currentIndex}
                                className="w-full h-full absolute inset-0"
                                initial={{ opacity: 0, scale: 1.05 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.98 }}
                                transition={{ duration: 0.6, ease: 'easeOut' }}
                            >
                                <picture>
                                    <source
                                        type="image/avif"
                                        srcSet={buildOptimizedSrcSet(
                                            activeSource,
                                            mediaProfile.widths,
                                            'avif',
                                            mediaProfile.quality.avif
                                        )}
                                        sizes={mediaProfile.sizes}
                                    />
                                    <source
                                        type="image/webp"
                                        srcSet={buildOptimizedSrcSet(
                                            activeSource,
                                            mediaProfile.widths,
                                            'webp',
                                            mediaProfile.quality.webp
                                        )}
                                        sizes={mediaProfile.sizes}
                                    />
                                    <img
                                        src={buildOptimizedImageUrl(
                                            activeSource,
                                            1280,
                                            'jpeg',
                                            mediaProfile.quality.jpeg
                                        )}
                                        alt={activeAlt}
                                        className="w-full h-full object-cover absolute inset-0"
                                        loading={imageLoadingMode}
                                        fetchPriority={imageFetchPriority}
                                        decoding="async"
                                        width={activeWidth}
                                        height={activeHeight}
                                    />
                                </picture>
                            </motion.div>
                        </AnimatePresence>
                    )}

                    {/* Bottom gradient scrim */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent pointer-events-none z-10" />

                    {/* Inset border highlight */}
                    <div
                        aria-hidden
                        className="absolute inset-0 rounded-[2rem] pointer-events-none z-30"
                        style={{ boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.12)' }}
                    />

                    {/* Navigation — left / right arrows, vertically centred */}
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

                    {/* Bottom bar: centred slide indicators + right-aligned CTA */}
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
        </motion.div>
    );
});
TeamPhotosCarousel.displayName = 'TeamPhotosCarousel';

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
    const { isMobile, shouldReduceAnimations } = usePerformanceMode();
    const [showTeamCarousel, setShowTeamCarousel] = useState(false);
    const [teamCarouselNearViewport, setTeamCarouselNearViewport] = useState(false);
    const teamCarouselHostRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const host = teamCarouselHostRef.current;
        if (!host) return;

        if (!('IntersectionObserver' in window)) {
            setTeamCarouselNearViewport(true);
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        setTeamCarouselNearViewport(true);
                        observer.disconnect();
                        return;
                    }
                }
            },
            {
                threshold: 0.01,
                rootMargin: isMobile ? '320px 0px 320px 0px' : '160px 0px 160px 0px',
            }
        );

        observer.observe(host);
        return () => observer.disconnect();
    }, [isMobile]);

    useEffect(() => {
        if (!teamCarouselNearViewport) return;

        // Keep the carousel out of the initial LCP window, especially on mobile.
        const revealDelayMs = isMobile ? 4200 : shouldReduceAnimations ? 1200 : 2500;
        const timeoutId = globalThis.setTimeout(() => setShowTeamCarousel(true), revealDelayMs);
        return () => globalThis.clearTimeout(timeoutId);
    }, [isMobile, shouldReduceAnimations, teamCarouselNearViewport]);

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
                {/* 1. Base Gradient - Soft purple and warm beige */}
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-100/40 via-transparent to-transparent dark:from-purple-900/20" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-amber-50/50 via-transparent to-transparent dark:from-amber-900/10" />

                {/* 3. Facial Silhouette Overlay */}
                <FacialSilhouette className="z-10" />

                {/* 4. Vignette & Atmosphere for depth */}
                <div className="absolute inset-0 bg-gradient-to-b from-white/42 via-transparent to-white/48 dark:from-black/52 dark:to-black/56 pointer-events-none" />
            </div>

            {/* Content Layer - Z-20 */}
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 relative z-20 pointer-events-auto">
                <div className="text-center">
                    {/* Futuristic 3D Glass Hero Panel */}
                    <FuturisticHeroPanel
                        headlineLine1Start={t('hero.headline.line1Start')}
                        headlineHighlight={t('hero.headline.highlight')}
                        headlineLine2={headlineLine2}
                        description={t('hero.description')}
                        primaryCta={t('hero.primaryCta')}
                        secondaryCta={t('hero.secondaryCta')}
                        localizeHref={localizeHref}
                    />

                    {/* Team Photos Carousel */}
                    <div
                        ref={teamCarouselHostRef}
                        data-bp="hero-team-carousel"
                        className="relative z-30 w-full pointer-events-auto"
                    >
                        {showTeamCarousel ? (
                            <TeamPhotosCarousel localizeHref={localizeHref} />
                        ) : null}
                    </div>
                </div>
            </div>
        </section>
    );
});

Hero.displayName = 'Hero';

export default Hero;
