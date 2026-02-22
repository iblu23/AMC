import { motion, AnimatePresence } from 'framer-motion';
import { memo, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { usePerformanceMode } from '../hooks/useReducedMotion';
import { useSectionPhotos } from '../hooks/useGallerySections';
import PhotoGridCarousel from './PhotoGridCarousel';
import FacialSilhouette from './FacialSilhouette';
import {
    buildOptimizedImageUrl,
    buildOptimizedSrcSet,
    normalizeImageSource,
} from '../utils/responsiveImageUrl';

const TeamPhotosCarousel = memo(() => {
    const { t } = useTranslation();
    const { photos, loading } = useSectionPhotos('home_team', { fallbackToImages: true });
    const [currentIndex, setCurrentIndex] = useState(0);

    const showNext = useCallback(() => {
        setCurrentIndex((prev) => (prev + 1) % photos.length);
    }, [photos.length]);

    const showPrev = useCallback(() => {
        setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
    }, [photos.length]);

    // Auto-advance
    useEffect(() => {
        if (photos.length <= 1) return;
        const interval = setInterval(showNext, 5000);
        return () => clearInterval(interval);
    }, [photos.length, showNext]);

    if (loading || photos.length === 0) return null;

    const activePhoto = photos[currentIndex];
    const activeSource = normalizeImageSource(activePhoto.url);
    const activeAlt = activePhoto.alt_text || t('home.team.altText');
    const activeWidth = activePhoto.width ?? 1200;
    const activeHeight = activePhoto.height ?? 630;

    return (
        <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.5, ease: 'easeOut' }}
            className="mt-8 sm:mt-10 w-full"
        >
            <p className="text-center text-xs uppercase tracking-[0.2em] text-primary font-medium mb-3">
                {t('home.team.label')}
            </p>
            <div
                className="relative rounded-2xl overflow-hidden shadow-2xl group border border-white/20"
                style={{ aspectRatio: '16/8.4' }}
            >
                <AnimatePresence mode="wait">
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
                                    [400, 800, 1200],
                                    'avif'
                                )}
                                sizes="(max-width: 640px) 100vw, (max-width: 1280px) 92vw, 1200px"
                            />
                            <source
                                type="image/webp"
                                srcSet={buildOptimizedSrcSet(
                                    activeSource,
                                    [400, 800, 1200],
                                    'webp'
                                )}
                                sizes="(max-width: 640px) 100vw, (max-width: 1280px) 92vw, 1200px"
                            />
                            <img
                                src={buildOptimizedImageUrl(activeSource, 800, 'jpeg')}
                                alt={activeAlt}
                                className="w-full h-full object-cover absolute inset-0"
                                loading="eager"
                                fetchPriority={currentIndex === 0 ? 'high' : 'auto'}
                                decoding={currentIndex === 0 ? 'sync' : 'async'}
                                width={activeWidth}
                                height={activeHeight}
                            />
                        </picture>
                    </motion.div>
                </AnimatePresence>

                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />

                {/* Conic border */}
                <div
                    className="absolute -inset-[1px] rounded-2xl bg-gradient-to-r from-primary/30 via-accent/20 to-warm/30 pointer-events-none"
                    style={{ zIndex: -1 }}
                />

                {/* Navigation */}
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

                {/* Dots */}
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
    const { t } = useTranslation();
    const { isMobile } = usePerformanceMode();

    return (
        <section
            id="start"
            data-bp="hero"
            className="relative min-h-screen flex items-center justify-center pt-32 pb-20 overflow-hidden"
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
                <div className="absolute inset-0 opacity-[0.40] mix-blend-overlay">
                    <PhotoGridCarousel />
                </div>

                {/* 3. Facial Silhouette Overlay */}
                <FacialSilhouette className="z-10" />

                {/* 4. Vignette & Atmosphere for depth */}
                <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/60 dark:from-black/60 dark:to-black/60 pointer-events-none" />
            </div>

            {/* Content Layer - Z-20 */}
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 relative z-20">
                <div className="text-center">
                    <motion.div
                        className="relative group w-full"
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                        whileHover={
                            !isMobile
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
                            className="absolute -inset-4 rounded-[2.5rem] blur-2xl group-hover:blur-3xl transition-all duration-500"
                            style={{
                                background:
                                    'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                                opacity: '0.2',
                            }}
                        />

                        {/* Layer 2: Glass Panel Container */}
                        <div className="relative rounded-[2rem] bg-white/40 dark:bg-black/20 backdrop-blur-xl shadow-2xl border border-white/40 dark:border-white/10 transition-all duration-500 overflow-hidden">
                            {/* Inner Shimmer */}
                            <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-transparent opacity-50 pointer-events-none" />

                            <div className="relative z-10 flex flex-col items-center justify-center px-6 py-10 sm:px-10 sm:py-12 md:py-16">
                                {/* Decorative elements */}
                                <motion.div
                                    className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"
                                    initial={{ scaleX: 0 }}
                                    animate={{ scaleX: 1 }}
                                    transition={{ duration: 1.5, delay: 0.2 }}
                                />

                                <div className="space-y-8 relative">
                                    {/* Top decorative line */}
                                    <motion.div
                                        className="h-[2px] w-48 mx-auto mb-6"
                                        style={{
                                            background:
                                                'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 25%, var(--line-color-2-hex) 75%, transparent 100%)',
                                            transformOrigin: 'center',
                                        }}
                                        initial={{ scaleX: 0, opacity: 0 }}
                                        animate={{ scaleX: 1, opacity: 1 }}
                                        transition={{
                                            duration: 0.9,
                                            delay: 0.2,
                                            ease: [0.22, 1, 0.36, 1],
                                        }}
                                    />

                                    <motion.h1
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ duration: 0.6, delay: 0.1 }}
                                        className="font-script relative text-5xl sm:text-6xl md:text-7xl lg:text-8xl px-2 leading-[0.9] tracking-tight"
                                    >
                                        <span className="block text-foreground drop-shadow-sm mb-2">
                                            {t('hero.headline.line1Start')}
                                        </span>
                                        <span className="block bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent transform origin-center hover:scale-105 transition-transform duration-500 cursor-default">
                                            {t('hero.headline.highlight')}
                                        </span>
                                        <span className="block text-4xl sm:text-5xl md:text-6xl mt-4 font-light text-foreground/80 font-serif">
                                            {t('hero.headline.line2')}
                                        </span>
                                    </motion.h1>

                                    <motion.p
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.8, delay: 0.3 }}
                                        className="relative text-base sm:text-lg md:text-xl max-w-2xl mx-auto px-4 leading-relaxed font-light text-foreground/70"
                                    >
                                        {t('hero.description')}
                                    </motion.p>

                                    <motion.div
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.8, delay: 0.5 }}
                                        className="pt-6 relative flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center items-center"
                                    >
                                        <Link
                                            href="/kontakt"
                                            className="group relative px-8 py-4 rounded-full bg-primary text-white font-medium tracking-widest text-sm uppercase overflow-hidden shadow-lg shadow-primary/30 hover:shadow-primary/50 transition-all duration-300 hover:-translate-y-1"
                                        >
                                            <span className="relative z-10 flex items-center gap-2">
                                                {t('hero.primaryCta')}
                                                <ChevronRight
                                                    size={16}
                                                    className="group-hover:translate-x-1 transition-transform"
                                                />
                                            </span>
                                            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                                        </Link>

                                        <Link
                                            href="/nasze-centrum"
                                            className="group relative px-8 py-4 rounded-full bg-transparent text-foreground font-medium tracking-widest text-sm uppercase border border-primary/20 hover:border-primary/50 hover:bg-primary/5 transition-all duration-300"
                                        >
                                            <span className="relative z-10">
                                                {t('hero.secondaryCta')}
                                            </span>
                                        </Link>
                                    </motion.div>
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    {/* Team Photos Carousel */}
                    <div
                        data-bp="hero-team-carousel"
                        className="relative z-30 w-full"
                        style={{
                            marginLeft: '-1.25rem',
                            marginRight: '-1.25rem',
                            marginTop: '-0.625rem',
                            marginBottom: '-0.625rem',
                            width: 'calc(100% + 2.5rem)',
                        }}
                    >
                        <TeamPhotosCarousel />
                    </div>
                </div>
            </div>
        </section>
    );
});

Hero.displayName = 'Hero';

export default Hero;
