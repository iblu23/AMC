import { motion, AnimatePresence } from 'framer-motion';
import { memo, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { usePerformanceMode } from '../hooks/useReducedMotion';
import { useSectionPhotos } from '../hooks/useGallerySections';
import { useSpecialties } from '../hooks/useSpecialties';
import InfiniteGridHero from './InfiniteGridHero';
import LiquidClinicalIcon from './LiquidClinicalIcon';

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

    const getPhotoUrl = (url: string) => (url.startsWith('/') ? url : `/${url}`);

    return (
        <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5, ease: 'easeOut' }}
            className="mt-8 sm:mt-10 max-w-4xl mx-auto"
        >
            <p className="text-center text-xs uppercase tracking-[0.2em] text-primary font-medium mb-3">
                {t('home.team.label')}
            </p>
            <div className="relative rounded-2xl overflow-hidden shadow-xl group" style={{ aspectRatio: '16/7' }}>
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
                <div className="absolute -inset-[1px] rounded-2xl bg-gradient-to-r from-primary/30 via-accent/20 to-warm/30 pointer-events-none" style={{ zIndex: -1 }} />

                {/* Navigation */}
                {photos.length > 1 && (
                    <div className="absolute inset-x-0 bottom-3 flex justify-center gap-3 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <button
                            onClick={showPrev}
                            className="p-2 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white hover:bg-white/40 transition-colors"
                            aria-label="Previous"
                        >
                            <ChevronLeft size={18} />
                        </button>
                        <button
                            onClick={showNext}
                            className="p-2 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white hover:bg-white/40 transition-colors"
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
                                        ? 'bg-white scale-110'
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
            className="relative min-h-screen flex items-center justify-center bg-transparent pt-32"
        >
            {/* 3D Infinite Grid Hero */}
            <div className="absolute inset-0 z-[1]">
                <InfiniteGridHero density={5} speed={50} />
            </div>

            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 py-6 relative z-20">
                <div className="text-center">
                    <motion.div
                        className="relative group"
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                        whileHover={
                            !isMobile
                                ? {
                                      scale: 1.01,
                                      y: -2,
                                      transition: { duration: 0.3, ease: 'easeOut' },
                                  }
                                : undefined
                        }
                        style={{ willChange: 'transform' }}
                    >
                        {/* Layer 1: Glow effect */}
                        <div className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300" style={{ background: `linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)`, opacity: 'var(--glow-opacity, 0.35)' }} />

                        {/* Layer 2: Gradient border */}
                        <div className="absolute -inset-[1px] bg-gradient-to-r from-primary via-accent to-warm dark:from-accent dark:via-primary dark:to-warm rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                        {/* Layer 3: Main panel with gradient background */}
                        <div className="relative overflow-hidden rounded-[1.25rem] surface-elevated shadow-xl group-hover:shadow-2xl transition-all duration-300">
                            <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                                {/* Layer 4: Interior Glass Panel */}
                                <div className="w-full rounded-[1rem] surface-glass p-4 sm:p-5 shadow-xl max-w-6xl mx-auto overflow-hidden group-hover:shadow-2xl transition-all duration-300">
                                    <div className="relative z-10 space-y-4">
                                        {/* Top decorative line */}
                                        <motion.div
                                            className="h-[2px] w-20 mx-auto"
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 30%, var(--line-color-2-hex) 70%, transparent 100%)',
                                            }}
                                            initial={{ width: 0, opacity: 0 }}
                                            animate={{ width: 80, opacity: 1 }}
                                            transition={{ duration: 0.8, delay: 0.2 }}
                                        />

                                        <motion.h1
                                            initial={{ opacity: 0, y: 30 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{
                                                duration: 0.8,
                                                delay: 0.1,
                                                ease: 'easeOut',
                                            }}
                                            className="font-script relative text-4xl sm:text-5xl md:text-6xl px-2 group-hover:scale-[1.02] transition-transform duration-300"
                                            style={{
                                                willChange: 'transform',
                                                fontWeight: 600,
                                                lineHeight: 1.625,
                                            }}
                                        >
                                            <span className="text-foreground">
                                                {t('hero.headline.line1Start')}{' '}
                                                <span className="text-foreground drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                                    {t('hero.headline.highlight')}
                                                </span>
                                            </span>{' '}
                                            <br />
                                            <span className="text-foreground">
                                                {t('hero.headline.line2')}
                                            </span>
                                        </motion.h1>

                                        <motion.p
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{
                                                duration: 0.8,
                                                delay: 0.2,
                                                ease: 'easeOut',
                                            }}
                                            className="relative text-sm sm:text-base md:text-lg max-w-2xl mx-auto px-4 leading-relaxed subpixel-antialiased text-center"
                                        >
                                            <span className="text-muted-foreground drop-shadow-sm font-medium">
                                                {t('hero.description')}
                                            </span>
                                        </motion.p>

                                        <motion.div
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{
                                                duration: 0.8,
                                                delay: 0.4,
                                                ease: 'easeOut',
                                            }}
                                            className="relative flex flex-col sm:flex-row gap-3 sm:gap-6 justify-center items-stretch sm:items-center px-4 max-w-lg sm:max-w-none mx-auto"
                                        >
                                            <div className="cta-animated-border w-full sm:w-auto">
                                                <Link
                                                    to="/kontakt"
                                                    className="btn-premium inline-flex items-center gap-3 self-start rounded-full bg-primary/80 px-6 py-5 text-sm font-normal uppercase tracking-widest text-white w-full sm:w-auto min-w-[240px] text-center"
                                                >
                                                    {t('hero.primaryCta')}
                                                </Link>
                                            </div>
                                            <div className="cta-animated-border w-full sm:w-auto">
                                                <Link
                                                    to="/nasze-centrum"
                                                    className="btn-premium inline-flex items-center gap-3 self-start rounded-full bg-primary/80 px-6 py-5 text-sm font-normal uppercase tracking-widest text-white w-full sm:w-auto min-w-[240px] text-center"
                                                >
                                                    {t('hero.secondaryCta')}
                                                </Link>
                                            </div>
                                        </motion.div>

                                        {/* Bottom decorative line */}
                                        <motion.div
                                            className="h-[2px] w-20 mx-auto"
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, transparent 0%, var(--line-color-2-hex) 30%, var(--line-color-1-hex) 70%, transparent 100%)',
                                            }}
                                            initial={{ width: 0, opacity: 0 }}
                                            animate={{ width: 80, opacity: 1 }}
                                            transition={{ duration: 0.8, delay: 0.3 }}
                                        />
                                    </div>

                                    {/* Shimmer effect inside panel */}
                                    <motion.div
                                        className="absolute inset-0 pointer-events-none"
                                        style={{
                                            background:
                                                'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.15) 50%, transparent 60%)',
                                        }}
                                        initial={{ x: '-100%' }}
                                        animate={{ x: '200%' }}
                                        transition={{
                                            duration: 1.5,
                                            delay: 0.5,
                                            ease: 'easeInOut',
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    {/* Team Photos Carousel */}
                    <div data-bp="hero-team-carousel">
                        <TeamPhotosCarousel />
                    </div>

                    {/* SVG Liquid Morph Filter — mercury-like organic edge treatment */}
                    <svg className="liquid-clinical-svg-filters" aria-hidden="true">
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
                    <div data-bp="hero-liquid-clinical" className="mt-10 sm:mt-14 relative max-w-5xl mx-auto">
                        {/* Layer 1: Panel Glow */}
                        <div className="absolute -inset-1 rounded-[1.25rem] blur-lg transition-all duration-300" style={{ background: `linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)`, opacity: 'var(--glow-opacity, 0.35)' }} />

                        {/* Layer 2: Panel Gradient border */}
                        <div className="absolute -inset-[1px] bg-gradient-to-r from-primary via-accent to-warm dark:from-accent dark:via-primary dark:to-warm rounded-[1.25rem] opacity-30 transition-all duration-300" />

                        {/* Layer 3: Panel surface */}
                        <div className="relative rounded-[1.25rem] surface-elevated shadow-xl transition-all duration-300">
                            <div className="relative z-10 p-3 md:p-4">
                                {/* Layer 4: Interior Glass Panel */}
                                <div className="w-full rounded-[1rem] surface-glass p-6 sm:p-8 shadow-xl transition-all duration-300">
                                    <div className="relative z-10">
                                        {specialtiesLoading ? (
                                            <div className="flex justify-center py-8">
                                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                                            </div>
                                        ) : specialtiesData.length === 0 ? null : (
                                            <div className="grid grid-cols-3 sm:grid-cols-6 gap-6 sm:gap-8 justify-items-center">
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
                </div>
            </div>
        </section>
    );
});

Hero.displayName = 'Hero';

export default Hero;
