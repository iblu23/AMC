import { useState, useEffect, useRef, TouchEvent } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';
import { usePerformanceMode, useBreakpoint, BREAKPOINTS } from '../hooks/useReducedMotion';
import { useContentLang } from '../hooks/useTranslatedContent';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

interface ApiTestimonial {
    id: number;
    author: string;
    content: string;
    rating: number;
    procedure_name?: string;
    review_date?: string | null;
    created_at: string;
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

    useEffect(() => {
        const langParam = lang && lang !== 'pl' ? `&lang=${lang}` : '';
        fetch(`${API_BASE_URL}/testimonials?limit=30${langParam}`)
            .then((r) => r.json())
            .then((json) => {
                if (json.success && Array.isArray(json.data) && json.data.length > 0) {
                    setApiTestimonials(json.data);
                }
            })
            .catch(() => {});
    }, [lang]);

    const localeMap: Record<string, string> = { pl: 'pl-PL', en: 'en-GB', de: 'de-DE' };
    const displayLocale = localeMap[lang] || 'pl-PL';

    const testimonials = apiTestimonials.map((t) => {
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
            rating: t.rating,
            date: formattedDate,
        };
    });

    const itemsPerSlide =
        width < BREAKPOINTS.SM ? 1 : width < BREAKPOINTS.LG ? 2 : width < BREAKPOINTS.XL ? 3 : 4;

    const maxIndex = Math.max(0, testimonials.length - itemsPerSlide);

    // Auto-scroll every 4 seconds - disabled on mobile for better control
    useEffect(() => {
        if (isMobile || prefersReducedMotion) return;

        const interval = setInterval(() => {
            setCurrentIndex((prev) => {
                const nextIndex = prev >= maxIndex ? 0 : prev + 1;
                return nextIndex;
            });
        }, 4000);

        return () => clearInterval(interval);
    }, [maxIndex, isMobile, prefersReducedMotion]);

    const transitionDuration = prefersReducedMotion ? '0ms' : '400ms';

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
            if (diff > 0 && currentIndex < maxIndex) {
                setCurrentIndex(currentIndex + 1);
            } else if (diff < 0 && currentIndex > 0) {
                setCurrentIndex(currentIndex - 1);
            }
        }
    };

    return (
        <section data-bp="testimonials" className="py-12 bg-transparent overflow-hidden">
            <div className="container mx-auto px-4 md:px-6">
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    className="group relative max-w-[1200px] mx-auto mb-1.5 theme-hover transition-all duration-300"
                >
                    {/* Layer 0: Beige glow (behind purple) */}
                    <div
                        className="absolute -inset-6 rounded-[2.5rem] blur-3xl group-hover:blur-[3.5rem] transition-all duration-700"
                        style={{
                            background:
                                'linear-gradient(135deg, var(--beige-iris-hex, #ede8f5) 0%, var(--beige-cashmere-hex, #f0e8ef) 50%, var(--beige-richest-hex, #cea277) 100%)',
                            opacity: '0.18',
                        }}
                    />

                    {/* Layer 1: Glow effect */}
                    <div
                        className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300"
                        style={{
                            background:
                                'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                            opacity: 'var(--glow-opacity, 0.35)',
                        }}
                    />

                    {/* Layer 2: Gradient border */}
                    <div className="absolute -inset-[1px] bg-gradient-to-r from-primary to-accent dark:from-accent dark:to-primary rounded-[1.25rem] opacity-20 group-hover:opacity-50 transition-all duration-300" />

                    {/* Layer 3: Main panel */}
                    <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                        <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                            {/* Layer 4: Outer Glass Panel */}
                            <div className="relative rounded-[2rem] surface-glass shadow-xl p-2 w-full">
                                {/* Layer 5: Inner Glass Panel */}
                                <div className="w-full rounded-[1.5rem] surface-gloss p-8 transition-all duration-300 overflow-hidden">
                                    <div className="relative z-10 space-y-3">
                                        {/* Top decorative line */}
                                        <motion.div
                                            className="h-[2px] w-20 mx-auto"
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 30%, var(--line-color-2-hex) 70%, transparent 100%)',
                                            }}
                                            initial={{ width: 0, opacity: 0 }}
                                            whileInView={{ width: 80, opacity: 1 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.8, delay: 0.2 }}
                                        />

                                        <p className="font-sans text-xs font-normal text-primary uppercase tracking-[0.08em] text-center">
                                            {t('nav.testimonials', 'Rekomendacje')}
                                        </p>
                                        <h3 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-center leading-tight">
                                            <span
                                                dangerouslySetInnerHTML={{
                                                    __html: t('testimonials.title'),
                                                }}
                                                className="text-foreground/70"
                                            />
                                        </h3>
                                        <p className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed text-center">
                                            <span className="text-foreground/70 font-medium">
                                                {t('testimonials.description')}
                                            </span>
                                        </p>
                                        <div className="flex items-center justify-center gap-2 pt-2">
                                            <div className="flex gap-1">
                                                {[...Array(5)].map((_, i) => (
                                                    <Star
                                                        key={i}
                                                        className="w-5 h-5 fill-yellow-400 text-yellow-400"
                                                    />
                                                ))}
                                            </div>
                                            <span className="text-foreground/80 font-normal group-hover:text-primary transition-colors duration-300">
                                                {t('testimonials.ratingLabel')}
                                            </span>
                                            <span className="text-foreground/50">
                                                • {t('testimonials.reviewCount', { count: 182 })}
                                            </span>
                                        </div>

                                        {/* Bottom decorative line */}
                                        <motion.div
                                            className="h-[2px] w-20 mx-auto"
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, transparent 0%, var(--line-color-2-hex) 30%, var(--line-color-1-hex) 70%, transparent 100%)',
                                            }}
                                            initial={{ width: 0, opacity: 0 }}
                                            whileInView={{ width: 80, opacity: 1 }}
                                            viewport={{ once: true }}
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
                                        whileInView={{ x: '200%' }}
                                        viewport={{ once: true }}
                                        transition={{
                                            duration: 1.5,
                                            delay: 0.5,
                                            ease: 'easeInOut',
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>

                <div
                    ref={carouselRef}
                    className="relative focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-lg"
                    role="region"
                    aria-label={t('a11y.testimonialsRegion')}
                    aria-live="polite"
                    tabIndex={0}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                >
                    <div className="overflow-hidden px-2 md:px-4">
                        <div
                            className="flex transition-transform ease-in-out"
                            style={{
                                transform: `translateX(-${currentIndex * (100 / itemsPerSlide)}%)`,
                                transitionDuration: transitionDuration,
                            }}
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
                                    <div className="relative group/card h-full theme-hover transition-all duration-300">
                                        {/* Layer 0: Beige glow (behind purple) */}
                                        <div
                                            className="absolute -inset-4 rounded-[1.5rem] blur-2xl group-hover/card:blur-3xl transition-all duration-500"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg, var(--beige-iris-hex, #ede8f5) 0%, var(--beige-cashmere-hex, #f0e8ef) 50%, var(--beige-richest-hex, #cea277) 100%)',
                                                opacity: '0.18',
                                            }}
                                        />
                                        {/* Layer 1: Glow effect */}
                                        <div
                                            className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover/card:blur-xl transition-all duration-300"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                                                opacity: 'var(--glow-opacity, 0.35)',
                                            }}
                                        />
                                        {/* Layer 2: Gradient border */}
                                        <div className="absolute -inset-[1px] bg-gradient-to-r from-primary to-accent dark:from-accent dark:to-primary rounded-[1.25rem] opacity-20 group-hover/card:opacity-50 transition-all duration-300" />
                                        {/* Layer 3: Main panel */}
                                        <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-lg border border-primary/10 group-hover/card:shadow-xl transition-all duration-300 h-full">
                                            {/* Layer 4: Outer glass */}
                                            <div className="relative rounded-[1rem] surface-glass p-2 m-2 h-[calc(100%-1rem)]">
                                                {/* Layer 5: Inner glass */}
                                                <div className="relative w-full h-full rounded-[0.75rem] surface-gloss p-5 flex flex-col transition-all duration-300 overflow-hidden">
                                                    {/* Inner shimmer */}
                                                    <div
                                                        className="absolute inset-0 pointer-events-none opacity-50"
                                                        style={{
                                                            background:
                                                                'linear-gradient(to bottom right, rgba(255,255,255,0.4) 0%, transparent 50%, transparent 100%)',
                                                        }}
                                                    />
                                                    <div className="relative z-10 flex flex-col flex-grow">
                                                        <div className="flex gap-1 mb-4">
                                                            {[...Array(testimonial.rating)].map(
                                                                (_, i) => (
                                                                    <Star
                                                                        key={i}
                                                                        className="w-4 h-4 fill-yellow-400 text-yellow-400"
                                                                    />
                                                                )
                                                            )}
                                                        </div>

                                                        <blockquote className="flex-grow mb-4">
                                                            <p className="text-foreground/80 leading-relaxed text-sm md:text-base line-clamp-6">
                                                                &ldquo;{testimonial.text}&rdquo;
                                                            </p>
                                                        </blockquote>

                                                        <div className="border-t border-primary/10 pt-4 mt-auto">
                                                            <p className="font-normal text-foreground mb-1">
                                                                {testimonial.author}
                                                            </p>
                                                            <p className="text-sm text-primary font-medium mb-1">
                                                                {testimonial.procedure}
                                                            </p>
                                                            <p className="text-xs text-foreground/50">
                                                                {testimonial.date}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="text-center mt-8">
                    <a
                        href="https://www.znanylekarz.pl/placowki/amc-art-medical-center"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-primary hover:text-warm font-medium transition-colors"
                    >
                        {t('testimonials.cta')}
                        <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                            />
                        </svg>
                    </a>
                </div>
            </div>
        </section>
    );
};

export default Testimonials;
