'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { memo, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { usePerformanceMode } from '../hooks/useReducedMotion';
import { useSectionPhotos } from '../hooks/useGallerySections';
import FacialSilhouette from './FacialSilhouette';
import {
    buildOptimizedImageUrl,
    buildOptimizedSrcSet,
    normalizeImageSource,
} from '../utils/responsiveImageUrl';

const PhotoGridCarousel = dynamic(() => import('./PhotoGridCarousel'), {
    ssr: false,
    loading: () => null,
});

const TeamPhotosCarousel = memo(() => {
    const { t } = useTranslation();
    const { photos, loading } = useSectionPhotos('home_team');
    const { shouldReduceAnimations } = usePerformanceMode();
    const [currentIndex, setCurrentIndex] = useState(0);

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

    if (loading || photos.length === 0) return null;

    const activePhoto = photos[currentIndex];
    const activeSource = normalizeImageSource(activePhoto.url);
    const activeAlt = activePhoto.alt_text || t('home.team.altText');
    const activeWidth = activePhoto.width ?? 1200;
    const activeHeight = activePhoto.height ?? 630;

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
                                    [640, 960, 1280, 1600, 1920],
                                    'avif'
                                )}
                                sizes="(max-width: 640px) 100vw, (max-width: 1280px) 92vw, 1600px"
                            />
                            <source
                                type="image/webp"
                                srcSet={buildOptimizedSrcSet(
                                    activeSource,
                                    [640, 960, 1280, 1600, 1920],
                                    'webp'
                                )}
                                sizes="(max-width: 640px) 100vw, (max-width: 1280px) 92vw, 1600px"
                            />
                            <img
                                src={buildOptimizedImageUrl(activeSource, 1280, 'jpeg', 88)}
                                alt={activeAlt}
                                className="w-full h-full object-cover absolute inset-0"
                                loading="lazy"
                                fetchPriority="auto"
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
                                        [640, 960, 1280, 1600, 1920],
                                        'avif'
                                    )}
                                    sizes="(max-width: 640px) 100vw, (max-width: 1280px) 92vw, 1600px"
                                />
                                <source
                                    type="image/webp"
                                    srcSet={buildOptimizedSrcSet(
                                        activeSource,
                                        [640, 960, 1280, 1600, 1920],
                                        'webp'
                                    )}
                                    sizes="(max-width: 640px) 100vw, (max-width: 1280px) 92vw, 1600px"
                                />
                                <img
                                    src={buildOptimizedImageUrl(activeSource, 1280, 'jpeg', 88)}
                                    alt={activeAlt}
                                    className="w-full h-full object-cover absolute inset-0"
                                    loading="lazy"
                                    fetchPriority="auto"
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
    const [showPhotoGrid, setShowPhotoGrid] = useState(false);
    const [showTeamCarousel, setShowTeamCarousel] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const onIdle = () => setShowPhotoGrid(true);

        if ('requestIdleCallback' in window) {
            const idleWindow = window as Window & {
                requestIdleCallback: (
                    callback: () => void,
                    options?: { timeout: number }
                ) => number;
                cancelIdleCallback?: (id: number) => void;
            };

            const idleId = idleWindow.requestIdleCallback(onIdle, { timeout: 1800 });
            return () => idleWindow.cancelIdleCallback?.(idleId);
        }

        const timeoutId = globalThis.setTimeout(onIdle, 1200);
        return () => globalThis.clearTimeout(timeoutId);
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (isMobile || shouldReduceAnimations) return;

        const onIdle = () => setShowTeamCarousel(true);

        if ('requestIdleCallback' in window) {
            const idleWindow = window as Window & {
                requestIdleCallback: (
                    callback: () => void,
                    options?: { timeout: number }
                ) => number;
                cancelIdleCallback?: (id: number) => void;
            };

            const idleId = idleWindow.requestIdleCallback(onIdle, { timeout: 2400 });
            return () => idleWindow.cancelIdleCallback?.(idleId);
        }

        const timeoutId = globalThis.setTimeout(onIdle, 1700);
        return () => globalThis.clearTimeout(timeoutId);
    }, [isMobile, shouldReduceAnimations]);

    return (
        <section
            id="start"
            data-bp="hero"
            className="relative isolate min-h-screen flex items-center justify-center pt-32 pb-20 overflow-hidden"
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

                {/* 2. Photo Grid - Lower opacity for subtle texture */}
                <div className="absolute inset-0 opacity-[0.54]">
                    {showPhotoGrid ? <PhotoGridCarousel /> : null}
                </div>

                {/* 3. Facial Silhouette Overlay */}
                <FacialSilhouette className="z-10" />

                {/* 4. Vignette & Atmosphere for depth */}
                <div className="absolute inset-0 bg-gradient-to-b from-white/42 via-transparent to-white/48 dark:from-black/52 dark:to-black/56 pointer-events-none" />
            </div>

            {/* Content Layer - Z-20 */}
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 relative z-20 pointer-events-auto">
                <div className="text-center">
                    <motion.div
                        className="relative group w-full pointer-events-auto"
                        initial={shouldReduceAnimations ? false : { opacity: 0, y: 30 }}
                        animate={shouldReduceAnimations ? undefined : { opacity: 1, y: 0 }}
                        transition={
                            shouldReduceAnimations
                                ? undefined
                                : { duration: 0.8, ease: [0.22, 1, 0.36, 1] }
                        }
                        whileHover={
                            !isMobile && !shouldReduceAnimations
                                ? {
                                      scale: 1.005,
                                      y: -4,
                                      transition: { duration: 0.4, ease: 'easeOut' },
                                  }
                                : undefined
                        }
                        style={{ willChange: 'transform' }}
                    >
                        {/* Layer 1: Glow effect */}
                        <div
                            className="absolute -inset-6 rounded-[2.5rem] blur-2xl group-hover:blur-3xl transition-all duration-500 pointer-events-none"
                            style={{
                                background:
                                    'linear-gradient(135deg, rgba(139, 92, 246, 0.15) 0%, rgba(206, 162, 119, 0.12) 50%, rgba(255, 255, 255, 0.08) 100%)',
                                opacity: '0.25',
                            }}
                        />

                        {/* Layer 2: Glass Panel Container with gradient border */}
                        <div className="relative rounded-[2.5rem] overflow-hidden">
                            {/* Gradient border frame */}
                            <div className="absolute inset-0 rounded-[2.5rem] p-px pointer-events-none">
                                <div className="w-full h-full rounded-[2.5rem] bg-gradient-to-br from-white/50 via-white/20 to-white/40 dark:from-white/30 dark:via-white/15 dark:to-white/25" />
                            </div>
                            {/* Inner glow border */}
                            <div
                                className="absolute inset-0 rounded-[2.5rem] -z-10 blur-sm pointer-events-none"
                                style={{
                                    background:
                                        'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(206, 162, 119, 0.08) 50%, rgba(255, 255, 255, 0.05) 100%)',
                                }}
                            />
                            {/* Main glass panel */}
                            <div className="relative rounded-[2.5rem] bg-gradient-to-br from-white/45 via-white/30 to-white/40 dark:from-white/15 dark:via-white/8 dark:to-white/12 backdrop-blur-[24px] shadow-2xl border border-white/30 dark:border-white/8 transition-all duration-500 overflow-hidden">
                                {/* Inner Shimmer */}
                                <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-transparent opacity-50 pointer-events-none" />
                                {/* Multi-layer glass effect */}
                                <div className="absolute inset-0 rounded-[2.5rem] bg-gradient-to-br from-white/20 via-white/10 to-white/15 dark:from-white/8 dark:via-white/4 dark:to-white/6 backdrop-blur-[16px] opacity-60 pointer-events-none" />
                                <div className="absolute inset-0 rounded-[2.5rem] bg-gradient-to-tl from-white/15 via-transparent to-transparent opacity-30 pointer-events-none" />

                                <div className="relative z-10 flex flex-col items-center justify-center px-6 py-10 sm:px-10 sm:py-12 md:py-16">
                                    {/* Enhanced decorative elements */}
                                    <motion.div
                                        className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent pointer-events-none"
                                        initial={{ scaleX: 0 }}
                                        animate={{ scaleX: 1 }}
                                        transition={{ duration: 1.5, delay: 0.2 }}
                                    />
                                    <motion.div
                                        className="absolute top-1 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-warm/20 to-transparent pointer-events-none"
                                        initial={{ scaleX: 0 }}
                                        animate={{ scaleX: 1 }}
                                        transition={{ duration: 1.8, delay: 0.3 }}
                                    />
                                    <motion.div
                                        className="absolute bottom-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-warm/20 to-transparent pointer-events-none"
                                        initial={{ scaleX: 0 }}
                                        animate={{ scaleX: 1 }}
                                        transition={{ duration: 1.8, delay: 0.4 }}
                                    />

                                    {/* Premium Logo Section */}
                                    <motion.div
                                        className="flex justify-center mb-8"
                                        initial={{ opacity: 0, scale: 0.8 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ duration: 0.6, delay: 0.15 }}
                                    >
                                        <div className="relative">
                                            {/* Logo glow effect */}
                                            <div
                                                className="absolute inset-0 -z-10 w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-full blur-xl pointer-events-none"
                                                style={{
                                                    background:
                                                        'radial-gradient(circle, rgba(139, 92, 246, 0.2) 0%, rgba(206, 162, 119, 0.15) 40%, transparent 70%)',
                                                }}
                                            />
                                            {/* Logo container with glass effect */}
                                            <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/60 dark:bg-white/10 backdrop-blur-md border border-white/30 dark:border-white/20 shadow-lg flex items-center justify-center overflow-hidden">
                                                <Image
                                                    src="/Kwiatek.png"
                                                    alt="Art Medical Center"
                                                    width={56}
                                                    height={56}
                                                    className="object-contain p-1"
                                                    priority
                                                />
                                            </div>
                                        </div>
                                    </motion.div>

                                    {/* Subtle logo tagline */}
                                    <motion.div
                                        className="flex items-center gap-3 mb-8"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ duration: 0.6, delay: 0.25 }}
                                    >
                                        <div className="h-px w-8 bg-gradient-to-r from-transparent to-primary/30" />
                                        <span className="text-xs uppercase tracking-[0.25em] text-foreground/50 font-medium">
                                            Art Medical Center
                                        </span>
                                        <div className="h-px w-8 bg-gradient-to-l from-transparent to-primary/30" />
                                    </motion.div>

                                    <div className="space-y-8 relative">
                                        {/* Elegant decorative separator */}
                                        <motion.div
                                            className="flex items-center justify-center gap-2 mb-6"
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{
                                                duration: 0.6,
                                                delay: 0.3,
                                                ease: [0.22, 1, 0.36, 1],
                                            }}
                                        >
                                            <div className="h-px w-12 bg-gradient-to-r from-transparent to-primary/40" />
                                            <div className="w-1.5 h-1.5 rounded-full bg-primary/50 rotate-45" />
                                            <div className="h-px w-12 bg-gradient-to-l from-transparent to-primary/40" />
                                        </motion.div>

                                        <motion.h1
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            transition={{ duration: 0.6, delay: 0.1 }}
                                            className="font-script relative text-5xl sm:text-6xl md:text-7xl lg:text-8xl px-2 leading-[0.9] tracking-tight"
                                        >
                                            <span className="block text-foreground drop-shadow-sm mb-2">
                                                {t('hero.headline.line1Start')}
                                            </span>
                                            <span className="block bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent transform origin-center hover:scale-105 transition-transform duration-500 cursor-default bg-[length:200%_auto] animate-gradient">
                                                {t('hero.headline.highlight')}
                                            </span>
                                            {headlineLine2 ? (
                                                <span className="block text-4xl sm:text-5xl md:text-6xl mt-4 font-light text-foreground/80 font-serif tracking-wide">
                                                    {headlineLine2}
                                                </span>
                                            ) : null}
                                        </motion.h1>

                                        <motion.p
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.8, delay: 0.3 }}
                                            className="relative text-base sm:text-lg md:text-xl max-w-2xl mx-auto px-4 leading-relaxed font-light text-foreground/70 tracking-wide"
                                        >
                                            {t('hero.description')}
                                        </motion.p>

                                        <motion.div
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.8, delay: 0.5 }}
                                            className="pt-6 relative z-30 flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center items-center pointer-events-auto"
                                        >
                                            <Link
                                                href={localizeHref('/konsultacja')}
                                                className="group relative z-30 px-10 py-4 rounded-full bg-gradient-to-r from-primary/10 via-primary/5 to-transparent text-foreground font-medium tracking-[0.15em] text-sm uppercase border border-primary/30 hover:border-primary/50 backdrop-blur-sm transition-all duration-300 hover:shadow-[0_0_20px_rgba(139,92,246,0.15)] pointer-events-auto"
                                            >
                                                <span className="relative z-10 flex items-center gap-2">
                                                    {t('hero.primaryCta')}
                                                    <ChevronRight
                                                        size={16}
                                                        className="group-hover:translate-x-1 transition-transform"
                                                    />
                                                </span>
                                                <div className="absolute inset-0 rounded-full bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                                            </Link>

                                            <Link
                                                href={localizeHref('/nasze-centrum')}
                                                className="group relative z-30 px-10 py-4 rounded-full bg-transparent text-foreground font-medium tracking-[0.15em] text-sm uppercase border border-primary/20 hover:border-primary/40 backdrop-blur-sm transition-all duration-300 pointer-events-auto"
                                            >
                                                <span className="relative z-10">
                                                    {t('hero.secondaryCta')}
                                                </span>
                                                <div className="absolute inset-0 rounded-full bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                                            </Link>
                                        </motion.div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    {/* Team Photos Carousel */}
                    <div
                        data-bp="hero-team-carousel"
                        className="relative z-30 w-full pointer-events-auto"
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
