import { useState, useEffect, useRef, TouchEvent } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { testimonials } from '../data/testimonialsData';
import { Star } from 'lucide-react';
import { usePerformanceMode } from '../hooks/useReducedMotion';

const Testimonials = () => {
    const { t } = useTranslation();
    const { isMobile, prefersReducedMotion } = usePerformanceMode();
    const [currentIndex, setCurrentIndex] = useState(0);
    const carouselRef = useRef<HTMLDivElement>(null);
    const [itemsPerSlide, setItemsPerSlide] = useState(4);
    const touchStartX = useRef(0);
    const touchEndX = useRef(0);

    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth < 640) {
                setItemsPerSlide(1);
            } else if (window.innerWidth < 1024) {
                setItemsPerSlide(2);
            } else if (window.innerWidth < 1280) {
                setItemsPerSlide(3);
            } else {
                setItemsPerSlide(4);
            }
        };

        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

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
        <section className="py-12 bg-transparent overflow-hidden">
            <div className="container mx-auto px-4 md:px-6">
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    whileHover={{
                        scale: 1.01,
                        y: -2,
                        transition: { duration: 0.3, ease: 'easeOut' },
                    }}
                    className="group relative max-w-[1200px] mx-auto mb-1.5"
                >
                    {/* Layer 1: Glow effect */}
                    <div className="absolute -inset-1 bg-gradient-to-r from-[#B29B89]/20 via-[#c4ad9d]/20 to-[#a08a78]/20 rounded-[1.25rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                    {/* Layer 2: Gradient border */}
                    <div className="absolute -inset-[1px] bg-gradient-to-r from-primary via-[#B29B89] to-accent dark:from-[#c4ad9d] dark:via-[#B29B89] dark:to-[#a08a78] rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                    {/* Layer 3: Main panel */}
                    <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                        <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                            {/* Layer 4: Interior Glass Panel */}
                            <div className="w-full rounded-[1rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-4 sm:p-5 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                                <div className="relative z-10 space-y-3">
                                    {/* Top decorative line */}
                                    <motion.div
                                        className="h-[2px] w-20 mx-auto"
                                        style={{
                                            background:
                                                'linear-gradient(90deg, transparent, #B29B89, #a08a78, #c4ad9d, #B29B89, transparent)',
                                        }}
                                        initial={{ width: 0, opacity: 0 }}
                                        whileInView={{ width: 80, opacity: 1 }}
                                        viewport={{ once: true }}
                                        transition={{ duration: 0.8, delay: 0.2 }}
                                    />

                                    <h2 className="font-sans text-xs font-normal text-primary uppercase tracking-[0.3em] text-center group-hover:scale-105 transition-transform duration-300">
                                        Testimonials
                                    </h2>
                                    <h3 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-center group-hover:scale-[1.02] transition-transform duration-300 leading-tight">
                                        <span
                                            dangerouslySetInnerHTML={{
                                                __html: t('testimonials.title'),
                                            }}
                                            className="text-slate-600 dark:text-slate-400 drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300 [&_.text-slate-600 dark:text-slate-400]:text-transparent [&_.text-slate-600 dark:text-slate-400]:bg-clip-text [&_.text-slate-600 dark:text-slate-400]:bg-gradient-to-r [&_.text-slate-600 dark:text-slate-400]:from-primary [&_.text-slate-600 dark:text-slate-400]:via-[#B29B89] [&_.text-slate-600 dark:text-slate-400]:to-accent dark:[&_.text-slate-600 dark:text-slate-400]:from-[#c4ad9d] dark:[&_.text-slate-600 dark:text-slate-400]:via-[#B29B89] dark:[&_.text-slate-600 dark:text-slate-400]:to-accent"
                                        />
                                    </h3>
                                    <p className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed subpixel-antialiased text-center">
                                        <span className="text-slate-600 dark:text-slate-400 drop-shadow-sm font-medium">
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
                                        <span className="text-slate-700 dark:text-slate-300 font-normal group-hover:text-primary transition-colors duration-300">
                                            {t('testimonials.ratingLabel')}
                                        </span>
                                        <span className="text-slate-500 dark:text-slate-400">
                                            • {t('testimonials.reviewCount', { count: 182 })}
                                        </span>
                                    </div>

                                    {/* Bottom decorative line */}
                                    <motion.div
                                        className="h-[2px] w-20 mx-auto"
                                        style={{
                                            background:
                                                'linear-gradient(90deg, transparent, #c4ad9d, #B29B89, #a08a78, #c4ad9d, transparent)',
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
                                    transition={{ duration: 1.5, delay: 0.5, ease: 'easeInOut' }}
                                />
                            </div>
                        </div>
                    </div>
                </motion.div>

                <div
                    ref={carouselRef}
                    className="relative focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-lg"
                    role="region"
                    aria-label="Rekomendacje pacjentów"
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
                                    aria-label={`Opinia ${index + 1} z ${testimonials.length}`}
                                >
                                    <div className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300 p-6 h-full flex flex-col border border-gray-100">
                                        <div className="flex gap-1 mb-4">
                                            {[...Array(testimonial.rating)].map((_, i) => (
                                                <Star
                                                    key={i}
                                                    className="w-4 h-4 fill-yellow-400 text-yellow-400"
                                                />
                                            ))}
                                        </div>

                                        <blockquote className="flex-grow mb-4">
                                            <p className="text-gray-700 leading-relaxed text-sm md:text-base line-clamp-6">
                                                &ldquo;{testimonial.text}&rdquo;
                                            </p>
                                        </blockquote>

                                        <div className="border-t border-gray-100 pt-4 mt-auto">
                                            <p className="font-normal text-gray-900 mb-1">
                                                {testimonial.author}
                                            </p>
                                            <p className="text-sm text-[#B29B89] font-medium mb-1">
                                                {testimonial.procedure}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                {testimonial.date}
                                            </p>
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
                        className="inline-flex items-center gap-2 text-[#B29B89] hover:text-[#a08a78] font-medium transition-colors"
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
