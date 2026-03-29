'use client';

import { useState, useEffect, useRef, TouchEvent, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Star, ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { usePerformanceMode, useBreakpoint, BREAKPOINTS } from '../hooks/useReducedMotion';
import { useContentLang } from '../hooks/useTranslatedContent';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';
const futuraFontStack = 'Futura, "Futura PT", "Avenir Next", Avenir, "Century Gothic", sans-serif';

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
                {/* Header Section - Hero-style Glass Panel */}
                <motion.div
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    className="group relative max-w-[1000px] mx-auto mb-16"
                    onMouseEnter={() => setIsHoveringNav(true)}
                    onMouseLeave={() => setIsHoveringNav(false)}
                >
                    {/* Layer 1: Outer glow - matching hero */}
                    <div
                        className="absolute -inset-8 rounded-[3rem] blur-3xl group-hover:blur-[4rem] transition-all duration-700"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(139, 92, 246, 0.12) 0%, rgba(206, 162, 119, 0.1) 50%, rgba(255, 255, 255, 0.06) 100%)',
                            opacity: '0.3',
                        }}
                    />

                    {/* Layer 2: Gradient border frame */}
                    <div className="absolute inset-0 rounded-[3rem] -z-10">
                        <div className="w-full h-full rounded-[3rem] p-px">
                            <div className="w-full h-full rounded-[3rem] bg-gradient-to-br from-white/40 via-white/15 to-white/30 dark:from-white/25 dark:via-white/10 dark:to-white/20" />
                        </div>
                    </div>

                    {/* Layer 3: Main glass panel - matching hero exactly */}
                    <div className="relative rounded-[3rem] bg-gradient-to-br from-white/45 via-white/30 to-white/40 dark:from-white/15 dark:via-white/8 dark:to-white/12 backdrop-blur-[24px] shadow-2xl border border-white/25 dark:border-white/8 transition-all duration-500 overflow-hidden">
                        {/* Inner shimmer layers - matching hero */}
                        <div className="absolute inset-0 bg-gradient-to-br from-white/35 via-transparent to-transparent opacity-40 pointer-events-none" />
                        <div className="absolute inset-0 rounded-[3rem] bg-gradient-to-br from-white/15 via-white/8 to-white/12 dark:from-white/6 dark:via-white/3 dark:to-white/5 backdrop-blur-[16px] opacity-50 pointer-events-none" />
                        <div className="absolute inset-0 rounded-[3rem] bg-gradient-to-tl from-white/12 via-transparent to-transparent opacity-25 pointer-events-none" />

                        <div className="relative z-10 p-6 md:p-8 lg:p-10">
                            {/* Top decorative lines */}
                            <motion.div
                                className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent"
                                initial={{ scaleX: 0 }}
                                whileInView={{ scaleX: 1 }}
                                viewport={{ once: true }}
                                transition={{ duration: 1.2, delay: 0.1 }}
                            />
                            <motion.div
                                className="absolute top-0.5 inset-x-0 h-px bg-gradient-to-r from-transparent via-warm/12 to-transparent"
                                initial={{ scaleX: 0 }}
                                whileInView={{ scaleX: 1 }}
                                viewport={{ once: true }}
                                transition={{ duration: 1.5, delay: 0.2 }}
                            />

                            <div className="space-y-6">
                                {/* Premium label — centered */}
                                <motion.p
                                    initial={{ opacity: 0, y: 10 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.6, delay: 0.15 }}
                                    className="font-sans text-xs font-normal text-primary uppercase tracking-[0.08em] text-center"
                                >
                                    {t('nav.testimonials', 'Rekomendacje')}
                                </motion.p>

                                {/* Title — centered */}
                                <motion.h3
                                    initial={{ opacity: 0, y: 15 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{
                                        duration: 0.6,
                                        delay: 0.25,
                                        ease: [0.22, 1, 0.36, 1],
                                    }}
                                    className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold text-foreground tracking-tight leading-tight text-center"
                                >
                                    {t('testimonials.title')}
                                </motion.h3>

                                {/* Gradient divider */}
                                <motion.div
                                    className="flex justify-center"
                                    initial={{ opacity: 0, scaleX: 0 }}
                                    whileInView={{ opacity: 1, scaleX: 1 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.6, delay: 0.3 }}
                                >
                                    <div className="h-px w-20 relative overflow-hidden">
                                        <div
                                            className="absolute inset-0"
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.4) 30%, rgba(206, 162, 119, 0.4) 70%, transparent 100%)',
                                            }}
                                        />
                                    </div>
                                </motion.div>

                                {/* Description */}
                                <motion.p
                                    initial={{ opacity: 0, y: 10 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.5, delay: 0.35 }}
                                    className="text-base sm:text-lg md:text-xl max-w-2xl mx-auto leading-relaxed font-light text-foreground/70 text-center"
                                >
                                    {t('testimonials.description')}
                                </motion.p>

                                {/* Rating stars — centered */}
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    whileInView={{ opacity: 1 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.6, delay: 0.45 }}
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
                                    <div className="h-4 w-px bg-foreground/10" />
                                    <span className="text-foreground/50 text-sm">
                                        {t('testimonials.ratingLabel')}
                                    </span>
                                    {totalReviewCount && (
                                        <span className="text-foreground/30 text-sm">
                                            •{' '}
                                            {t('testimonials.reviewCount', {
                                                count: totalReviewCount,
                                            })}
                                        </span>
                                    )}
                                </motion.div>

                                {/* Bottom decorative flourish */}
                                <motion.div
                                    className="flex justify-center"
                                    initial={{ opacity: 0 }}
                                    whileInView={{ opacity: 1 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.4, delay: 0.5 }}
                                >
                                    <div className="flex items-center gap-2">
                                        <div className="h-px w-5 bg-gradient-to-r from-transparent to-primary/30" />
                                        <div className="w-1 h-1 rounded-full bg-primary/40" />
                                        <div className="h-px w-5 bg-gradient-to-l from-transparent to-primary/30" />
                                    </div>
                                </motion.div>
                            </div>

                            {/* Bottom decorative lines */}
                            <motion.div
                                className="absolute bottom-0.5 inset-x-0 h-px bg-gradient-to-r from-transparent via-warm/12 to-transparent"
                                initial={{ scaleX: 0 }}
                                whileInView={{ scaleX: 1 }}
                                viewport={{ once: true }}
                                transition={{ duration: 1.5, delay: 0.3 }}
                            />
                            <motion.div
                                className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent"
                                initial={{ scaleX: 0 }}
                                whileInView={{ scaleX: 1 }}
                                viewport={{ once: true }}
                                transition={{ duration: 1.2, delay: 0.4 }}
                            />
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
                            style={{ fontFamily: futuraFontStack }}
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
