'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { memo, useState, useEffect, useCallback } from 'react';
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

const TeamPhotosCarousel = memo(() => {
    const { t } = useTranslation();
    const { photos, loading } = useSectionPhotos('home_team');
    const { shouldReduceAnimations } = usePerformanceMode();
    const [currentIndex, setCurrentIndex] = useState(0);
    const [deviceMediaClass, setDeviceMediaClass] = useState<DeviceMediaClass>('desktop');

    const showNext = useCallback(() => {
        setCurrentIndex((prev) => (prev + 1) % photos.length);
    }, [photos.length]);

    const showPrev = useCallback(() => {
        setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
    }, [photos.length]);

    useEffect(() => {
        if (shouldReduceAnimations) return;
        if (photos.length <= 1) return;
        const interval = setInterval(showNext, 5000);
        return () => clearInterval(interval);
    }, [photos.length, shouldReduceAnimations, showNext]);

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

    return (
        <motion.div
            initial={shouldReduceAnimations ? false : { opacity: 0, y: 30 }}
            whileInView={shouldReduceAnimations ? undefined : { opacity: 1, y: 0 }}
            viewport={shouldReduceAnimations ? undefined : { once: true }}
            transition={
                shouldReduceAnimations ? undefined : { duration: 0.8, delay: 0.5, ease: 'easeOut' }
            }
            className="mt-8 sm:mt-10 w-full"
        >
            <p className="text-center text-xs uppercase tracking-[0.2em] text-primary font-medium mb-3">
                {t('home.team.label')}
            </p>
            <div
                className="relative rounded-2xl overflow-hidden shadow-2xl group border border-white/20"
                style={{ aspectRatio: '16/8.4' }}
            >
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
                                loading="eager"
                                fetchPriority="high"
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
                            transition={{ duration: 0.5, ease: 'easeOut' }}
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
                                    loading="eager"
                                    fetchPriority="high"
                                    decoding="async"
                                    width={activeWidth}
                                    height={activeHeight}
                                />
                            </picture>
                        </motion.div>
                    </AnimatePresence>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />

                <div
                    className="absolute -inset-[1px] rounded-2xl bg-gradient-to-r from-primary/30 via-accent/20 to-warm/30 pointer-events-none"
                    style={{ zIndex: -1 }}
                />

                {photos.length > 1 && (
                    <div className="absolute inset-x-0 bottom-3 flex justify-center gap-3 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <button
                            onClick={showPrev}
                            className="p-2 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white hover:bg-white/40 transition-colors hover:scale-110 active:scale-95"
                            aria-label={t('a11y.previous', 'Poprzednie')}
                        >
                            <ChevronLeft size={18} />
                        </button>
                        <button
                            onClick={showNext}
                            className="p-2 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white hover:bg-white/40 transition-colors hover:scale-110 active:scale-95"
                            aria-label={t('a11y.next', 'Następne')}
                        >
                            <ChevronRight size={18} />
                        </button>
                    </div>
                )}

                {photos.length > 1 && photos.length <= 10 && (
                    <div className="absolute bottom-3 right-3 flex gap-1.5 z-20">
                        {photos.map((_, i) => (
                            <button
                                key={i}
                                onClick={() => setCurrentIndex(i)}
                                className={`w-2 h-2 rounded-full transition-all duration-300 ${
                                    i === currentIndex
                                        ? 'bg-white scale-125'
                                        : 'bg-white/40 hover:bg-white/60'
                                }`}
                                aria-label={t('a11y.slide', {
                                    defaultValue: 'Slajd {{index}}',
                                    index: i + 1,
                                })}
                            />
                        ))}
                    </div>
                )}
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

    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (isMobile || shouldReduceAnimations) return;

        // Team carousel loads after photo grid, past LCP window.
        const timeoutId = globalThis.setTimeout(() => setShowTeamCarousel(true), 2500);
        return () => globalThis.clearTimeout(timeoutId);
    }, [isMobile, shouldReduceAnimations]);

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
                        data-bp="hero-team-carousel"
                        className="relative z-30 w-full pointer-events-auto mt-12"
                    >
                        {!isMobile && showTeamCarousel ? <TeamPhotosCarousel /> : null}
                    </div>
                </div>
            </div>
        </section>
    );
});

Hero.displayName = 'Hero';

export default Hero;
