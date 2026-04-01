'use client';

import { useState, useEffect, useRef, TouchEvent, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Star, ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { usePerformanceMode, useBreakpoint, BREAKPOINTS } from '../hooks/useReducedMotion';
import { useContentLang } from '../hooks/useTranslatedContent';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

/* ─── Canonical design tokens — FuturisticHeroPanel / IntroGlassPanel ─────── */
const HERO_EASE: [number, number, number, number] = [0.22, 0.61, 0.36, 1];

const TESTIMONIALS_DECORATIVE_LINE_GRADIENT =
    'linear-gradient(90deg, transparent 0%, rgba(174, 145, 157, 0.45) 12%, rgba(174, 145, 159, 0.45) 24%, rgba(151, 124, 137, 0.45) 36%, rgba(143, 116, 129, 0.45) 48%, rgba(134, 104, 119, 0.45) 60%, rgba(119, 82, 98, 0.45) 72%, rgba(91, 59, 74, 0.45) 84%, rgba(63, 33, 46, 0.45) 92%, transparent 100%)';

const TESTIMONIALS_DECORATIVE_DOT_COLOR = 'rgba(119, 82, 98, 0.35)';

const PANEL_BORDER_GRADIENT =
    'linear-gradient(148deg, rgba(91,59,74,0.55) 0%, rgba(119,82,98,0.55) 18%, rgba(151,124,137,0.55) 38%, rgba(174,145,157,0.55) 50%, rgba(151,124,137,0.55) 62%, rgba(134,104,119,0.55) 82%, rgba(63,33,46,0.55) 100%)';

const PLUM_DEEP = 'rgb(119, 82, 98)';
const PLUM_TEXT = 'rgba(46, 25, 43, 0.80)';
const PLUM_MUTED = 'rgba(46, 25, 43, 0.55)';
const PLUM_FAINT = 'rgba(46, 25, 43, 0.35)';
const CHAMPAGNE_BORDER = 'rgba(206, 163, 120, 0.22)';
const CHAMPAGNE_BORDER_HOVER = 'rgba(206, 163, 120, 0.42)';

const premiumUiSansStyle = {
    fontFamily: 'var(--font-body, sans-serif)',
    fontKerning: 'none' as const,
    fontVariantLigatures: 'none' as const,
} as const;

interface ApiTestimonial {
    id: number;
    author: string;
    content: string;
    rating: number;
    procedure_name?: string;
    doctor_name?: string;
    review_date?: string | null;
    created_at: string;
}

interface Testimonial {
    id: number;
    text: string;
    author: string;
    procedure: string;
    doctor: string;
    rating: number;
    date: string;
}

const Testimonials = () => {
    const { t } = useTranslation();
    const lang = useContentLang();
    const { isMobile, prefersReducedMotion } = usePerformanceMode();
    const { width } = useBreakpoint();
    const [currentIndex, setCurrentIndex] = useState(0);
    const carouselRef = useRef<HTMLDivElement>(null);
    const touchStartX = useRef(0);
    const touchEndX = useRef(0);
    const [apiTestimonials, setApiTestimonials] = useState<ApiTestimonial[]>([]);
    const [totalReviewCount, setTotalReviewCount] = useState<number | null>(null);
    const [isHoveringNav, setIsHoveringNav] = useState(false);
    const initializedRef = useRef(false);

    useEffect(() => {
        const langParam = lang && lang !== 'pl' ? `&lang=${lang}` : '';
        fetch(`${API_BASE_URL}/testimonials?limit=30${langParam}`)
            .then((r) => r.json())
            .then((json) => {
                if (json.success && json.data) {
                    const { testimonials: items, totalReviewCount: total } = json.data as {
                        testimonials: ApiTestimonial[];
                        totalReviewCount: number | null;
                    };
                    if (Array.isArray(items) && items.length > 0) {
                        setApiTestimonials(items);
                    }
                    if (typeof total === 'number' && total > 0) {
                        setTotalReviewCount(total);
                    }
                }
            })
            .catch(() => {});
    }, [lang]);

    const localeMap: Record<string, string> = { pl: 'pl-PL', en: 'en-GB', de: 'de-DE' };
    const displayLocale = localeMap[lang] || 'pl-PL';

    const testimonials: Testimonial[] = apiTestimonials.map((t) => {
        const rawDate = t.review_date || t.created_at;
        const parsedDate = rawDate ? new Date(rawDate) : null;
        const formattedDate =
            parsedDate && !isNaN(parsedDate.getTime())
                ? parsedDate.toLocaleDateString(displayLocale, {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                  })
                : '';
        return {
            id: t.id,
            text: t.content,
            author: t.author,
            procedure: t.procedure_name || '',
            doctor: t.doctor_name || '',
            rating: t.rating,
            date: formattedDate,
        };
    });

    const itemsPerSlide =
        width < BREAKPOINTS.SM ? 1 : width < BREAKPOINTS.LG ? 2 : width < BREAKPOINTS.XL ? 3 : 4;

    const maxIndex = Math.max(0, testimonials.length - itemsPerSlide);

    // Auto-scroll every 4 seconds
    useEffect(() => {
        if (isMobile || prefersReducedMotion) return;

        const interval = setInterval(() => {
            if (!isHoveringNav) {
                setCurrentIndex((prev) => {
                    const nextIndex = prev >= maxIndex ? 0 : prev + 1;
                    return nextIndex;
                });
            }
        }, 5000);

        return () => clearInterval(interval);
    }, [maxIndex, isMobile, prefersReducedMotion, isHoveringNav]);

    // Center the carousel on initial load so it is visually balanced left and right
    useEffect(() => {
        if (!initializedRef.current && testimonials.length > 0) {
            initializedRef.current = true;
            const midIndex = Math.floor(Math.max(0, testimonials.length - itemsPerSlide) / 2);
            setCurrentIndex(midIndex);
        }
    }, [testimonials.length, itemsPerSlide]);

    const transitionDuration = prefersReducedMotion ? '0ms' : '500ms';

    // Navigation handlers
    const goToSlide = useCallback(
        (index: number) => {
            const wrappedIndex =
                maxIndex === 0 ? 0 : ((index % (maxIndex + 1)) + (maxIndex + 1)) % (maxIndex + 1);
            setCurrentIndex(wrappedIndex);
        },
        [maxIndex]
    );

    const goNext = useCallback(() => {
        goToSlide(currentIndex + 1);
    }, [currentIndex, goToSlide]);

    const goPrev = useCallback(() => {
        goToSlide(currentIndex - 1);
    }, [currentIndex, goToSlide]);

    // Touch swipe handlers
    const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
        touchStartX.current = e.touches[0].clientX;
    };

    const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
        touchEndX.current = e.touches[0].clientX;
    };

    const handleTouchEnd = (): void => {
        const swipeThreshold = 50;
        const diff = touchStartX.current - touchEndX.current;

        if (Math.abs(diff) > swipeThreshold) {
            if (diff > 0) {
                goNext();
            } else {
                goPrev();
            }
        }
    };

    // Keyboard navigation
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowLeft') goPrev();
        if (e.key === 'ArrowRight') goNext();
    };

    return (
        <section data-bp="testimonials" className="py-0 bg-transparent overflow-hidden">
            <div className="container mx-auto px-4 md:px-6 max-w-[1400px]">
                {/* Header Section — Hero-style Glass Panel */}
                <motion.div
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, ease: [0.22, 0.61, 0.36, 1] }}
                    className="group relative max-w-[1000px] mx-auto mb-16"
                    onMouseEnter={() => setIsHoveringNav(true)}
                    onMouseLeave={() => setIsHoveringNav(false)}
                >
                    {/* ═══ BORDER — Mask-based gradient stroke (1/3 of hero = ~5 px) ═══ */}
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-0"
                        style={{
                            borderRadius: '2rem',
                            padding: '5px',
                            background: `linear-gradient(
                                148deg,
                                rgba(91, 59, 74, 0.55)     0%,
                                rgba(119, 82, 98, 0.55)   18%,
                                rgba(151, 124, 137, 0.55)  38%,
                                rgba(174, 145, 157, 0.55)  50%,
                                rgba(151, 124, 137, 0.55)  62%,
                                rgba(134, 104, 119, 0.55)  82%,
                                rgba(63, 33, 46, 0.55)    100%
                            )`,
                            WebkitMask:
                                'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                            WebkitMaskComposite: 'xor',
                            maskComposite: 'exclude',
                            zIndex: 10,
                        }}
                    />

                    {/* ═══ MAIN PANEL — warm off-white beige glass surface ═══ */}
                    <div
                        className="relative rounded-[2rem] overflow-hidden"
                        style={{
                            background: `linear-gradient(
                                160deg,
                                rgba(255, 253, 250, 0.78) 0%,
                                rgba(252, 248, 242, 0.74) 45%,
                                rgba(250, 245, 238, 0.70) 100%
                            )`,
                            backdropFilter: 'blur(28px) saturate(1.6) brightness(1.02)',
                            WebkitBackdropFilter: 'blur(28px) saturate(1.6) brightness(1.02)',
                            border: '1px solid rgba(206, 163, 120, 0.18)',
                            boxShadow:
                                '0 1px 0 rgba(255,255,255,0.88) inset, 0 6px 28px rgba(0,0,0,0.05)',
                            zIndex: 2,
                        }}
                    >
                        {/* Top decorative rule */}
                        <div
                            aria-hidden
                            className="absolute top-0 inset-x-0 h-px pointer-events-none"
                            style={{ background: TESTIMONIALS_DECORATIVE_LINE_GRADIENT }}
                        />
                        {/* Bottom decorative rule */}
                        <div
                            aria-hidden
                            className="absolute bottom-0 inset-x-0 h-px pointer-events-none"
                            style={{ background: TESTIMONIALS_DECORATIVE_LINE_GRADIENT }}
                        />

                        {/* Subtle inner radial highlight */}
                        <div
                            aria-hidden
                            className="absolute inset-0 rounded-[2rem] pointer-events-none"
                            style={{
                                background:
                                    'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.15) 0%, transparent 60%)',
                            }}
                        />

                        <div className="relative z-10 p-6 md:p-8 lg:p-10">
                            <div className="space-y-6">
                                {/* Tag with plum decorative lines */}
                                <motion.div
                                    initial={{ opacity: 0, y: 8 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{
                                        duration: 0.32,
                                        delay: 0.08,
                                        ease: [0.22, 0.61, 0.36, 1],
                                    }}
                                    className="flex items-center justify-center gap-3"
                                >
                                    <div
                                        className="h-px w-8"
                                        style={{
                                            background: TESTIMONIALS_DECORATIVE_LINE_GRADIENT,
                                        }}
                                    />
                                    <span
                                        className="font-sans text-xs font-medium uppercase"
                                        style={{
                                            letterSpacing: '0.22em',
                                            color: 'rgba(46, 25, 43, 0.55)',
                                        }}
                                    >
                                        {t('nav.testimonials', 'Rekomendacje')}
                                    </span>
                                    <div
                                        className="h-px w-8"
                                        style={{
                                            background: TESTIMONIALS_DECORATIVE_LINE_GRADIENT,
                                        }}
                                    />
                                </motion.div>

                                {/* Title */}
                                <motion.h3
                                    initial={{ opacity: 0, y: 14 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{
                                        duration: 0.42,
                                        delay: 0.16,
                                        ease: [0.22, 0.61, 0.36, 1],
                                    }}
                                    className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-tight text-center"
                                    style={{ color: 'rgb(119, 82, 98)' }}
                                >
                                    {t('testimonials.title')}
                                </motion.h3>

                                {/* Plum decorative divider */}
                                <motion.div
                                    className="flex justify-center"
                                    initial={{ opacity: 0, scaleX: 0 }}
                                    whileInView={{ opacity: 1, scaleX: 1 }}
                                    viewport={{ once: true }}
                                    transition={{
                                        duration: 0.5,
                                        delay: 0.24,
                                        ease: [0.22, 0.61, 0.36, 1],
                                    }}
                                    style={{ transformOrigin: 'center center' }}
                                >
                                    <div
                                        className="h-[2px] w-20 rounded-full"
                                        style={{
                                            background:
                                                'linear-gradient(90deg, transparent 0%, rgba(119, 82, 98, 0.5) 25%, rgba(91, 59, 74, 0.7) 50%, rgba(119, 82, 98, 0.5) 75%, transparent 100%)',
                                        }}
                                    />
                                </motion.div>

                                {/* Description */}
                                <motion.p
                                    initial={{ opacity: 0, y: 10 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.42, delay: 0.32 }}
                                    className="text-base sm:text-lg md:text-xl max-w-2xl mx-auto leading-relaxed font-light text-center"
                                    style={{ color: 'rgba(46, 25, 43, 0.70)' }}
                                >
                                    {t('testimonials.description')}
                                </motion.p>

                                {/* Rating stars */}
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    whileInView={{ opacity: 1 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.6, delay: 0.4 }}
                                    className="flex items-center justify-center gap-3"
                                >
                                    <div className="flex gap-1">
                                        {[...Array(5)].map((_, i) => (
                                            <Star
                                                key={i}
                                                className="w-4 h-4 fill-yellow-400/80 text-yellow-400/80"
                                            />
                                        ))}
                                    </div>
                                    <div
                                        className="h-4 w-px"
                                        style={{ background: 'rgba(46, 25, 43, 0.10)' }}
                                    />
                                    <span
                                        className="text-sm"
                                        style={{ color: 'rgba(46, 25, 43, 0.50)' }}
                                    >
                                        {t('testimonials.ratingLabel')}
                                    </span>
                                    {totalReviewCount && (
                                        <span
                                            className="text-sm"
                                            style={{ color: 'rgba(46, 25, 43, 0.30)' }}
                                        >
                                            •{' '}
                                            {t('testimonials.reviewCount', {
                                                count: totalReviewCount,
                                            })}
                                        </span>
                                    )}
                                </motion.div>

                                {/* Bottom ornament — diamond dot motif */}
                                <motion.div
                                    className="flex justify-center"
                                    initial={{ opacity: 0 }}
                                    whileInView={{ opacity: 1 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.4, delay: 0.48 }}
                                >
                                    <div className="flex items-center gap-2">
                                        <div
                                            className="h-px w-7"
                                            style={{
                                                background:
                                                    'linear-gradient(to right, transparent, rgba(143, 116, 129, 0.30))',
                                            }}
                                        />
                                        <div
                                            className="w-1 h-1 rotate-45"
                                            style={{
                                                background: TESTIMONIALS_DECORATIVE_DOT_COLOR,
                                            }}
                                        />
                                        <div
                                            className="h-px w-7"
                                            style={{
                                                background:
                                                    'linear-gradient(to left, transparent, rgba(143, 116, 129, 0.30))',
                                            }}
                                        />
                                    </div>
                                </motion.div>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Carousel Section */}
                <div
                    className="relative"
                    onMouseEnter={() => setIsHoveringNav(true)}
                    onMouseLeave={() => setIsHoveringNav(false)}
                >
                    {/* Ambient plum glow — subtle field beneath all cards */}
                    <div
                        aria-hidden
                        className="absolute -inset-x-2 inset-y-0 rounded-[2.5rem] blur-3xl -z-10 pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(119,82,98,0.07) 0%, rgba(206,163,120,0.05) 50%, transparent 100%)',
                        }}
                    />

                    {/* Navigation Arrows — hero secondary-button language */}
                    <div className="absolute -left-5 top-1/2 -translate-y-1/2 z-20 hidden md:block">
                        <button
                            onClick={goPrev}
                            disabled={maxIndex === 0}
                            className="group/nav relative w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 disabled:opacity-25 disabled:cursor-not-allowed"
                            style={{
                                background: 'rgba(255, 253, 250, 0.82)',
                                border: `1px solid ${CHAMPAGNE_BORDER}`,
                                boxShadow:
                                    '0 2px 12px rgba(46,25,43,0.07), 0 1px 0 rgba(255,255,255,0.9) inset',
                            }}
                            onMouseEnter={(e) => {
                                const el = e.currentTarget;
                                el.style.boxShadow =
                                    '0 4px 18px rgba(93,58,93,0.13), 0 1px 0 rgba(255,255,255,0.9) inset';
                                el.style.borderColor = CHAMPAGNE_BORDER_HOVER;
                                el.style.transform = 'translateY(-1px)';
                            }}
                            onMouseLeave={(e) => {
                                const el = e.currentTarget;
                                el.style.boxShadow =
                                    '0 2px 12px rgba(46,25,43,0.07), 0 1px 0 rgba(255,255,255,0.9) inset';
                                el.style.borderColor = CHAMPAGNE_BORDER;
                                el.style.transform = 'translateY(0)';
                            }}
                            aria-label={t('a11y.previous', 'Poprzednie')}
                        >
                            <ChevronLeft size={16} style={{ color: PLUM_MUTED }} />
                        </button>
                    </div>

                    <div className="absolute -right-5 top-1/2 -translate-y-1/2 z-20 hidden md:block">
                        <button
                            onClick={goNext}
                            disabled={maxIndex === 0}
                            className="group/nav relative w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 disabled:opacity-25 disabled:cursor-not-allowed"
                            style={{
                                background: 'rgba(255, 253, 250, 0.82)',
                                border: `1px solid ${CHAMPAGNE_BORDER}`,
                                boxShadow:
                                    '0 2px 12px rgba(46,25,43,0.07), 0 1px 0 rgba(255,255,255,0.9) inset',
                            }}
                            onMouseEnter={(e) => {
                                const el = e.currentTarget;
                                el.style.boxShadow =
                                    '0 4px 18px rgba(93,58,93,0.13), 0 1px 0 rgba(255,255,255,0.9) inset';
                                el.style.borderColor = CHAMPAGNE_BORDER_HOVER;
                                el.style.transform = 'translateY(-1px)';
                            }}
                            onMouseLeave={(e) => {
                                const el = e.currentTarget;
                                el.style.boxShadow =
                                    '0 2px 12px rgba(46,25,43,0.07), 0 1px 0 rgba(255,255,255,0.9) inset';
                                el.style.borderColor = CHAMPAGNE_BORDER;
                                el.style.transform = 'translateY(0)';
                            }}
                            aria-label={t('a11y.next', 'Następne')}
                        >
                            <ChevronRight size={16} style={{ color: PLUM_MUTED }} />
                        </button>
                    </div>

                    {/* Carousel Container */}
                    <div
                        ref={carouselRef}
                        className="relative focus:outline-none"
                        role="region"
                        aria-label={t('a11y.testimonialsRegion')}
                        aria-live="polite"
                        tabIndex={0}
                        onTouchStart={handleTouchStart}
                        onTouchMove={handleTouchMove}
                        onTouchEnd={handleTouchEnd}
                        onKeyDown={handleKeyDown}
                    >
                        <div className="overflow-visible px-2 md:px-4">
                            <motion.div
                                className="flex"
                                style={{
                                    transform: `translateX(-${currentIndex * (100 / itemsPerSlide)}%)`,
                                    transitionDuration: transitionDuration,
                                }}
                                transition={{ ease: [0.22, 1, 0.36, 1] }}
                            >
                                {testimonials.map((testimonial, index) => (
                                    <div
                                        key={testimonial.id}
                                        className="flex-shrink-0 px-2 md:px-3"
                                        style={{ width: `${100 / itemsPerSlide}%` }}
                                        role="group"
                                        aria-roledescription="slide"
                                        aria-label={t('testimonials.slideLabel', {
                                            index: index + 1,
                                            total: testimonials.length,
                                        })}
                                    >
                                        <motion.div
                                            initial={{ opacity: 0, y: 20 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={{ once: true }}
                                            transition={{
                                                duration: 0.5,
                                                delay: Math.min(index * 0.1, 0.3),
                                                ease: HERO_EASE,
                                            }}
                                            className="relative group/card h-full"
                                        >
                                            {/* Gradient border mask — mirrors hero panel layer C */}
                                            <div
                                                aria-hidden
                                                className="pointer-events-none absolute inset-0"
                                                style={{
                                                    borderRadius: '2rem',
                                                    padding: '1px',
                                                    background: PANEL_BORDER_GRADIENT,
                                                    WebkitMask:
                                                        'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                                                    WebkitMaskComposite: 'xor',
                                                    maskComposite: 'exclude',
                                                    zIndex: 10,
                                                    transition: 'opacity 300ms ease',
                                                }}
                                            />

                                            {/* Main glass surface — warm off-white, hero panel language */}
                                            <div
                                                className="relative overflow-hidden rounded-[2rem] h-full transition-all duration-500"
                                                style={{
                                                    background:
                                                        'linear-gradient(160deg, rgba(255,253,250,0.78) 0%, rgba(252,248,242,0.72) 45%, rgba(250,245,238,0.68) 100%)',
                                                    backdropFilter:
                                                        'blur(20px) saturate(1.5) brightness(1.01)',
                                                    WebkitBackdropFilter:
                                                        'blur(20px) saturate(1.5) brightness(1.01)',
                                                    border: `1px solid ${CHAMPAGNE_BORDER}`,
                                                    boxShadow:
                                                        '0 1px 0 rgba(255,255,255,0.88) inset, 0 4px 24px rgba(0,0,0,0.04)',
                                                    zIndex: 2,
                                                }}
                                                onMouseEnter={(e) => {
                                                    const el = e.currentTarget;
                                                    el.style.boxShadow =
                                                        '0 1px 0 rgba(255,255,255,0.88) inset, 0 8px 32px rgba(46,25,43,0.07)';
                                                    el.style.borderColor = CHAMPAGNE_BORDER_HOVER;
                                                }}
                                                onMouseLeave={(e) => {
                                                    const el = e.currentTarget;
                                                    el.style.boxShadow =
                                                        '0 1px 0 rgba(255,255,255,0.88) inset, 0 4px 24px rgba(0,0,0,0.04)';
                                                    el.style.borderColor = CHAMPAGNE_BORDER;
                                                }}
                                            >
                                                {/* Top decorative rule */}
                                                <div
                                                    aria-hidden
                                                    className="absolute top-0 inset-x-0 h-px pointer-events-none"
                                                    style={{
                                                        background:
                                                            TESTIMONIALS_DECORATIVE_LINE_GRADIENT,
                                                    }}
                                                />

                                                <div className="relative z-10 flex flex-col h-full p-6 md:p-8">
                                                    {/* Card header — rating + quote mark */}
                                                    <div className="flex items-start justify-between mb-5">
                                                        <div className="flex gap-0.5">
                                                            {[...Array(testimonial.rating)].map(
                                                                (_, i) => (
                                                                    <Star
                                                                        key={i}
                                                                        className="w-3 h-3"
                                                                        style={{
                                                                            fill: 'rgba(206,163,120,0.75)',
                                                                            color: 'rgba(206,163,120,0.75)',
                                                                        }}
                                                                    />
                                                                )
                                                            )}
                                                        </div>
                                                        <Quote
                                                            className="w-4 h-4 flex-shrink-0"
                                                            style={{
                                                                color: TESTIMONIALS_DECORATIVE_DOT_COLOR,
                                                                opacity: 0.6,
                                                            }}
                                                        />
                                                    </div>

                                                    {/* Testimonial text */}
                                                    <blockquote className="flex-grow mb-6">
                                                        <p
                                                            className="leading-relaxed text-sm md:text-base font-light line-clamp-5"
                                                            style={{
                                                                color: PLUM_TEXT,
                                                                ...premiumUiSansStyle,
                                                            }}
                                                        >
                                                            &ldquo;{testimonial.text}&rdquo;
                                                        </p>
                                                    </blockquote>

                                                    {/* Author — elegant separator + plum motif */}
                                                    <div className="mt-auto pt-4">
                                                        {/* Hairline rule */}
                                                        <div
                                                            className="mb-4 h-px"
                                                            style={{
                                                                background:
                                                                    TESTIMONIALS_DECORATIVE_LINE_GRADIENT,
                                                            }}
                                                        />
                                                        <div className="flex items-center gap-3">
                                                            {/* Initial monogram — champagne ring */}
                                                            <div
                                                                className="relative w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                                                                style={{
                                                                    background:
                                                                        'linear-gradient(135deg, rgba(255,253,250,0.9) 0%, rgba(252,248,242,0.85) 100%)',
                                                                    border: `1px solid ${CHAMPAGNE_BORDER_HOVER}`,
                                                                    boxShadow:
                                                                        '0 1px 0 rgba(255,255,255,0.9) inset',
                                                                }}
                                                            >
                                                                <span
                                                                    className="text-xs font-medium"
                                                                    style={{
                                                                        color: PLUM_DEEP,
                                                                        ...premiumUiSansStyle,
                                                                    }}
                                                                >
                                                                    {testimonial.author
                                                                        .charAt(0)
                                                                        .toUpperCase()}
                                                                </span>
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p
                                                                    className="font-medium text-sm truncate"
                                                                    style={{
                                                                        color: PLUM_TEXT,
                                                                        ...premiumUiSansStyle,
                                                                    }}
                                                                >
                                                                    {testimonial.author}
                                                                </p>
                                                                {testimonial.procedure && (
                                                                    <p
                                                                        className="text-xs truncate mt-0.5"
                                                                        style={{
                                                                            color: PLUM_MUTED,
                                                                            ...premiumUiSansStyle,
                                                                        }}
                                                                    >
                                                                        {testimonial.procedure}
                                                                    </p>
                                                                )}
                                                                {testimonial.doctor && (
                                                                    <p
                                                                        className="text-xs truncate"
                                                                        style={{
                                                                            color: PLUM_FAINT,
                                                                            ...premiumUiSansStyle,
                                                                        }}
                                                                    >
                                                                        {testimonial.doctor}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </div>
                                                        {testimonial.date && (
                                                            <p
                                                                className="text-xs mt-3"
                                                                style={{
                                                                    color: PLUM_FAINT,
                                                                    ...premiumUiSansStyle,
                                                                }}
                                                            >
                                                                {testimonial.date}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </motion.div>
                                    </div>
                                ))}
                            </motion.div>
                        </div>
                    </div>

                    {/* Dot Navigation — plum-scale, hero dot language */}
                    {testimonials.length > itemsPerSlide && (
                        <div className="flex justify-center items-center gap-2 mt-10">
                            {/* Prev */}
                            <button
                                onClick={goPrev}
                                disabled={maxIndex === 0}
                                className="p-2 rounded-full transition-colors duration-200 disabled:opacity-20 disabled:cursor-not-allowed"
                                style={{ color: PLUM_FAINT }}
                                aria-label={t('a11y.previous', 'Poprzednie')}
                            >
                                <ChevronLeft size={13} />
                            </button>

                            {/* Dot indicators */}
                            <div className="flex gap-1.5 px-2">
                                {Array.from({ length: maxIndex + 1 }).map((_, i) => {
                                    const showDot =
                                        itemsPerSlide >= testimonials.length
                                            ? true
                                            : i === 0 ||
                                              i === maxIndex ||
                                              Math.abs(i - currentIndex) <= 1;

                                    if (!showDot && i !== Math.floor((maxIndex + 1) / 2))
                                        return null;
                                    if (!showDot)
                                        return (
                                            <span
                                                key={i}
                                                className="text-xs mx-0.5"
                                                style={{ color: PLUM_FAINT }}
                                            >
                                                ···
                                            </span>
                                        );

                                    return (
                                        <button
                                            key={i}
                                            onClick={() => goToSlide(i)}
                                            className="relative h-1.5 rounded-full transition-all duration-300"
                                            style={{
                                                width: i === currentIndex ? '2rem' : '0.375rem',
                                                background:
                                                    i === currentIndex
                                                        ? 'linear-gradient(90deg, rgba(119,82,98,0.7) 0%, rgba(91,59,74,0.85) 50%, rgba(119,82,98,0.7) 100%)'
                                                        : 'rgba(119,82,98,0.18)',
                                            }}
                                            aria-label={t('a11y.slide', {
                                                defaultValue: 'Slajd {{index}}',
                                                index: i + 1,
                                            })}
                                        />
                                    );
                                })}
                            </div>

                            {/* Next */}
                            <button
                                onClick={goNext}
                                disabled={maxIndex === 0}
                                className="p-2 rounded-full transition-colors duration-200 disabled:opacity-20 disabled:cursor-not-allowed"
                                style={{ color: PLUM_FAINT }}
                                aria-label={t('a11y.next', 'Następne')}
                            >
                                <ChevronRight size={13} />
                            </button>
                        </div>
                    )}

                    {/* Progress counter — minimal, editorial */}
                    {testimonials.length > itemsPerSlide && (
                        <motion.div
                            className="flex justify-center items-center gap-2 mt-3"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.5 }}
                        >
                            <span
                                className="text-xs font-light"
                                style={{ color: PLUM_FAINT, ...premiumUiSansStyle }}
                            >
                                {currentIndex + 1}
                            </span>
                            <div
                                className="h-px w-6"
                                style={{ background: 'rgba(119,82,98,0.15)' }}
                            />
                            <span
                                className="text-xs font-light"
                                style={{ color: PLUM_FAINT, ...premiumUiSansStyle }}
                            >
                                {maxIndex + 1}
                            </span>
                        </motion.div>
                    )}
                </div>

                {/* CTA — hero secondary button language */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: 0.3, ease: HERO_EASE }}
                    className="text-center mt-12"
                >
                    <a
                        href="https://www.znanylekarz.pl/placowki/amc-art-medical-center"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group/cta inline-flex items-center gap-2.5 px-9 py-3.5 rounded-full transition-all duration-300"
                        style={{
                            background: 'transparent',
                            border: '1px solid rgba(93,58,93,0.28)',
                        }}
                        onMouseEnter={(e) => {
                            const el = e.currentTarget;
                            el.style.background = 'rgba(93,58,93,0.05)';
                            el.style.borderColor = 'rgba(93,58,93,0.45)';
                        }}
                        onMouseLeave={(e) => {
                            const el = e.currentTarget;
                            el.style.background = 'transparent';
                            el.style.borderColor = 'rgba(93,58,93,0.28)';
                        }}
                    >
                        <span
                            className="relative z-10 text-sm font-medium uppercase"
                            style={{
                                letterSpacing: '0.14em',
                                color: PLUM_MUTED,
                                ...premiumUiSansStyle,
                            }}
                        >
                            {t('testimonials.cta')}
                        </span>
                        <ChevronRight
                            size={14}
                            className="group-hover/cta:translate-x-0.5 transition-transform duration-200"
                            style={{ color: PLUM_MUTED }}
                        />
                    </a>
                </motion.div>
            </div>
        </section>
    );
};

export default Testimonials;
