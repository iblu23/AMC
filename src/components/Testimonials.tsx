'use client';

import { useState, useEffect, useRef, TouchEvent, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Star, ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { usePerformanceMode, useBreakpoint, BREAKPOINTS } from '../hooks/useReducedMotion';
import { useContentLang } from '../hooks/useTranslatedContent';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';
const premiumUiSansFontFamily = 'var(--font-body, sans-serif)';

/* ─── Design tokens aligned with FuturisticHeroPanel / IntroGlassPanel ──── */

const TESTIMONIALS_DECORATIVE_LINE_GRADIENT =
    'linear-gradient(90deg, transparent 0%, rgba(174, 145, 157, 0.45) 12%, rgba(174, 145, 159, 0.45) 24%, rgba(151, 124, 137, 0.45) 36%, rgba(143, 116, 129, 0.45) 48%, rgba(134, 104, 119, 0.45) 60%, rgba(119, 82, 98, 0.45) 72%, rgba(91, 59, 74, 0.45) 84%, rgba(63, 33, 46, 0.45) 92%, transparent 100%)';

const TESTIMONIALS_DECORATIVE_DOT_COLOR = 'rgba(119, 82, 98, 0.35)';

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
                    {/* Unified ambient glow — always-on, wraps every card as one continuous field */}
                    <div
                        className="absolute -inset-x-2 inset-y-0 rounded-[2.5rem] blur-3xl -z-10 pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(206, 162, 119, 0.08) 50%, rgba(255, 255, 255, 0.05) 100%)',
                            opacity: '0.35',
                        }}
                    />
                    {/* Navigation Arrows - Hero-style */}
                    <div className="absolute -left-4 top-1/2 -translate-y-1/2 z-20 hidden md:block">
                        <motion.button
                            onClick={goPrev}
                            disabled={maxIndex === 0}
                            className="group/nav relative w-12 h-12 rounded-full bg-white/30 dark:bg-white/10 backdrop-blur-md border border-white/40 dark:border-white/20 shadow-lg flex items-center justify-center transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/50 dark:hover:bg-white/20"
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.95 }}
                            aria-label={t('a11y.previous', 'Poprzednie')}
                        >
                            <ChevronLeft
                                size={20}
                                className="text-foreground/70 group-hover/nav:text-foreground transition-colors duration-200"
                            />
                            {/* Glow effect on hover */}
                            <div className="absolute inset-0 rounded-full opacity-0 group-hover/nav:opacity-100 transition-opacity duration-300 -z-10 blur-md bg-gradient-to-r from-primary/20 to-accent/20" />
                        </motion.button>
                    </div>

                    <div className="absolute -right-4 top-1/2 -translate-y-1/2 z-20 hidden md:block">
                        <motion.button
                            onClick={goNext}
                            disabled={maxIndex === 0}
                            className="group/nav relative w-12 h-12 rounded-full bg-white/30 dark:bg-white/10 backdrop-blur-md border border-white/40 dark:border-white/20 shadow-lg flex items-center justify-center transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/50 dark:hover:bg-white/20"
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.95 }}
                            aria-label={t('a11y.next', 'Następne')}
                        >
                            <ChevronRight
                                size={20}
                                className="text-foreground/70 group-hover/nav:text-foreground transition-colors duration-200"
                            />
                            {/* Glow effect on hover */}
                            <div className="absolute inset-0 rounded-full opacity-0 group-hover/nav:opacity-100 transition-opacity duration-300 -z-10 blur-md bg-gradient-to-r from-primary/20 to-accent/20" />
                        </motion.button>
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
                                                ease: [0.22, 1, 0.36, 1],
                                            }}
                                            className="relative group/card h-full"
                                        >
                                            {/* Card Layer 1: Outer glow */}
                                            <div
                                                className="absolute -inset-5 rounded-[2rem] blur-2xl group-hover/card:blur-3xl transition-all duration-500"
                                                style={{
                                                    background:
                                                        'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(206, 162, 119, 0.08) 50%, rgba(255, 255, 255, 0.05) 100%)',
                                                    opacity: '0.25',
                                                }}
                                            />

                                            {/* Card Layer 2: Gradient border */}
                                            <div className="absolute inset-0 rounded-[2rem] -z-10">
                                                <div className="w-full h-full rounded-[2rem] p-px">
                                                    <div className="w-full h-full rounded-[2rem] bg-gradient-to-br from-white/35 via-white/12 to-white/25 dark:from-white/20 dark:via-white/8 dark:to-white/15" />
                                                </div>
                                            </div>

                                            {/* Card Layer 3: Main glass panel */}
                                            <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/10 dark:via-white/5 dark:to-white/8 backdrop-blur-[20px] shadow-xl border border-white/20 dark:border-white/6 transition-all duration-500 group-hover/card:shadow-2xl h-full">
                                                {/* Card shimmer */}
                                                <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-transparent opacity-30 pointer-events-none" />
                                                <div className="absolute inset-0 rounded-[2rem] bg-gradient-to-tl from-white/10 via-transparent to-transparent opacity-20 pointer-events-none" />

                                                <div className="relative z-10 flex flex-col h-full p-6 md:p-8">
                                                    {/* Card header with quote mark */}
                                                    <div className="flex items-start justify-between mb-4">
                                                        <div className="flex gap-1">
                                                            {[...Array(testimonial.rating)].map(
                                                                (_, i) => (
                                                                    <Star
                                                                        key={i}
                                                                        className="w-3.5 h-3.5 fill-yellow-400/70 text-yellow-400/70"
                                                                    />
                                                                )
                                                            )}
                                                        </div>
                                                        <Quote className="w-5 h-5 text-primary/20" />
                                                    </div>

                                                    {/* Testimonial text */}
                                                    <blockquote className="flex-grow mb-6">
                                                        <p className="text-foreground/70 leading-relaxed text-sm md:text-base font-light line-clamp-5">
                                                            &ldquo;{testimonial.text}&rdquo;
                                                        </p>
                                                    </blockquote>

                                                    {/* Author info with elegant separator */}
                                                    <div className="mt-auto pt-5 border-t border-transparent">
                                                        <div className="flex items-center gap-3">
                                                            {/* Avatar placeholder with gradient */}
                                                            <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 via-primary/10 to-accent/20 border border-primary/15 flex items-center justify-center flex-shrink-0">
                                                                <span className="text-sm font-medium text-foreground/60">
                                                                    {testimonial.author
                                                                        .charAt(0)
                                                                        .toUpperCase()}
                                                                </span>
                                                                <div
                                                                    className="absolute inset-0 rounded-full -z-10 blur-sm"
                                                                    style={{
                                                                        background:
                                                                            'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
                                                                    }}
                                                                />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="font-medium text-foreground text-sm truncate">
                                                                    {testimonial.author}
                                                                </p>
                                                                {testimonial.doctor && (
                                                                    <p className="text-xs text-foreground/50 truncate">
                                                                        {testimonial.doctor}
                                                                    </p>
                                                                )}
                                                                <p className="text-xs text-primary/70 font-medium truncate">
                                                                    {testimonial.procedure}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <p className="text-xs text-foreground/35 mt-3">
                                                            {testimonial.date}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </motion.div>
                                    </div>
                                ))}
                            </motion.div>
                        </div>
                    </div>

                    {/* Dot Navigation - Hero-style with glass effect */}
                    {testimonials.length > itemsPerSlide && (
                        <div className="flex justify-center items-center gap-2 mt-10">
                            {/* Previous dots button */}
                            <button
                                onClick={goPrev}
                                disabled={maxIndex === 0}
                                className="p-2 rounded-full text-foreground/30 disabled:opacity-20 disabled:cursor-not-allowed hover:text-foreground/60 transition-colors"
                                aria-label={t('a11y.previous', 'Poprzednie')}
                            >
                                <ChevronLeft size={14} />
                            </button>

                            {/* Dot indicators */}
                            <div className="flex gap-1.5 px-2">
                                {Array.from({ length: maxIndex + 1 }).map((_, i) => {
                                    // Show limited dots with ellipsis logic for large number of slides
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
                                                className="text-foreground/20 text-xs mx-0.5"
                                            >
                                                ...
                                            </span>
                                        );

                                    return (
                                        <button
                                            key={i}
                                            onClick={() => goToSlide(i)}
                                            className={`relative h-2 rounded-full transition-all duration-300 ${
                                                i === currentIndex
                                                    ? 'w-8 bg-gradient-to-r from-primary to-accent'
                                                    : 'w-2 bg-foreground/20 hover:bg-foreground/40'
                                            }`}
                                            aria-label={t('a11y.slide', {
                                                defaultValue: 'Slajd {{index}}',
                                                index: i + 1,
                                            })}
                                        >
                                            {i === currentIndex && (
                                                <motion.div
                                                    className="absolute inset-0 rounded-full bg-white/30"
                                                    layoutId="activeDot"
                                                    transition={{
                                                        type: 'spring',
                                                        stiffness: 300,
                                                        damping: 30,
                                                    }}
                                                />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Next dots button */}
                            <button
                                onClick={goNext}
                                disabled={maxIndex === 0}
                                className="p-2 rounded-full text-foreground/30 disabled:opacity-20 disabled:cursor-not-allowed hover:text-foreground/60 transition-colors"
                                aria-label={t('a11y.next', 'Następne')}
                            >
                                <ChevronRight size={14} />
                            </button>
                        </div>
                    )}

                    {/* Progress indicator */}
                    {testimonials.length > itemsPerSlide && (
                        <motion.div
                            className="flex justify-center items-center gap-2 mt-4"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.5 }}
                        >
                            <span className="text-xs text-foreground/30 font-light">
                                {currentIndex + 1}
                            </span>
                            <div className="h-px w-8 bg-foreground/10" />
                            <span className="text-xs text-foreground/30 font-light">
                                {maxIndex + 1}
                            </span>
                        </motion.div>
                    )}
                </div>

                {/* CTA Section */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: 0.3 }}
                    className="text-center mt-12"
                >
                    <a
                        href="https://www.znanylekarz.pl/placowki/amc-art-medical-center"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group/cta inline-flex items-center gap-3 px-8 py-4 rounded-full bg-gradient-to-r from-primary/8 via-primary/4 to-transparent text-foreground/70 font-medium tracking-[0.1em] text-sm uppercase border border-primary/20 hover:border-primary/40 backdrop-blur-sm transition-all duration-300 hover:shadow-[0_0_25px_rgba(139,92,246,0.12)]"
                    >
                        <span
                            className="relative z-10 flex items-center gap-2"
                            style={{ fontFamily: premiumUiSansFontFamily }}
                        >
                            {t('testimonials.cta')}
                            <ChevronRight
                                size={16}
                                className="group-hover/cta:translate-x-1 transition-transform duration-300"
                            />
                        </span>
                        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover/cta:opacity-100 transition-opacity duration-300" />
                    </a>
                </motion.div>
            </div>
        </section>
    );
};

export default Testimonials;
