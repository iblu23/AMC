import { motion, AnimatePresence } from 'framer-motion';
import { memo, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { usePerformanceMode } from '../hooks/useReducedMotion';
import { useSectionPhotos } from '../hooks/useGallerySections';
import { useSpecialties } from '../hooks/useSpecialties';
import PhotoGridCarousel from './PhotoGridCarousel';
import LiquidClinicalIcon from './LiquidClinicalIcon';
import FacialSilhouette from './FacialSilhouette';

const TeamPhotosCarousel = memo(() => {
    const { t } = useTranslation();
    const { photos, loading } = useSectionPhotos('home_team');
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

    const getPhotoUrl = (url: string) =>
        url.startsWith('/') || url.startsWith('http') ? url : `/${url}`;

    return (
        <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.5, ease: 'easeOut' }}
            className="mt-8 sm:mt-10 max-w-4xl mx-auto"
        >
            <p className="text-center text-xs uppercase tracking-[0.2em] text-primary font-medium mb-3">
                {t('home.team.label')}
            </p>
            <div
                className="relative rounded-2xl overflow-hidden shadow-2xl group border border-white/20"
                style={{ aspectRatio: '16/7' }}
            >
                <AnimatePresence mode="wait">
                    <motion.img
                        key={currentIndex}
                        src={getPhotoUrl(photos[currentIndex].url)}
                        alt={photos[currentIndex].alt_text || t('home.team.altText')}
                        className="w-full h-full object-cover absolute inset-0"
                        initial={{ opacity: 0, scale: 1.05 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        transition={{ duration: 0.5, ease: 'easeOut' }}
                        loading="eager"
                    />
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
                            aria-label="Previous"
                        >
                            <ChevronLeft size={18} />
                        </button>
                        <button
                            onClick={showNext}
                            className="p-2 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white hover:bg-white/40 transition-colors hover:scale-110 active:scale-95"
                            aria-label="Next"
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
                                aria-label={`Slide ${i + 1}`}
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
    const { specialties: specialtiesData, loading: specialtiesLoading } = useSpecialties();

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
                        className="relative group inline-block max-w-5xl mx-auto"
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
                                        className="h-[1px] w-24 mx-auto bg-primary/40 leading-none mb-6"
                                        initial={{ width: 0, opacity: 0 }}
                                        animate={{ width: 96, opacity: 1 }}
                                        transition={{ duration: 0.8, delay: 0.2 }}
                                    />

                                    <motion.h1
                                        initial={{ opacity: 0, filter: 'blur(10px)' }}
                                        animate={{ opacity: 1, filter: 'blur(0px)' }}
                                        transition={{ duration: 1, delay: 0.1 }}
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
                                            to="/kontakt"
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
                                            to="/nasze-centrum"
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
                    <div data-bp="hero-team-carousel" className="relative z-30">
                        <TeamPhotosCarousel />
                    </div>

                    {/* SVG Liquid Morph Filter */}
                    <svg
                        className="liquid-clinical-svg-filters absolute w-0 h-0"
                        aria-hidden="true"
                    >
                        <defs>
                            <filter id="liquid-morph-filter">
                                <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
                                <feColorMatrix
                                    in="blur"
                                    type="matrix"
                                    values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -9"
                                    result="morph"
                                />
                                <feComposite in="SourceGraphic" in2="morph" operator="atop" />
                            </filter>
                        </defs>
                    </svg>

                    {/* Liquid Clinical Specialty Icons */}
                    <div
                        data-bp="hero-liquid-clinical"
                        className="mt-12 sm:mt-16 relative max-w-6xl mx-auto z-30"
                    >
                        <div className="relative rounded-[2rem] bg-white/30 dark:bg-white/5 backdrop-blur-md shadow-xl border border-white/20 p-2">
                            <div className="w-full rounded-[1.5rem] bg-white/40 dark:bg-black/20 backdrop-blur-sm p-8 transition-all duration-300">
                                {specialtiesLoading ? (
                                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-8 sm:gap-12 justify-items-center">
                                        {Array.from({ length: 6 }).map((_, i) => (
                                            <div
                                                key={i}
                                                className="flex flex-col items-center gap-3 animate-pulse"
                                            >
                                                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-primary/10" />
                                                <div className="h-3 w-16 rounded bg-primary/10" />
                                            </div>
                                        ))}
                                    </div>
                                ) : specialtiesData.length === 0 ? (
                                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-8 sm:gap-12 justify-items-center">
                                        {Array.from({ length: 6 }).map((_, i) => (
                                            <div
                                                key={i}
                                                className="flex flex-col items-center gap-3 opacity-30"
                                            >
                                                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-primary/10" />
                                                <div className="h-3 w-16 rounded bg-primary/10" />
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-8 sm:gap-12 justify-items-center">
                                        {specialtiesData.map((specialty, index) => (
                                            <LiquidClinicalIcon
                                                key={specialty.id}
                                                image={specialty.image_url}
                                                labelKey={specialty.label_key}
                                                index={index}
                                                totalCount={specialtiesData.length}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
});

Hero.displayName = 'Hero';

export default Hero;
