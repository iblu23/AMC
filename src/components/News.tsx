'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { LayoutGroup, motion, useInView } from 'framer-motion';
import { Calendar, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Image from 'next/image';
import { useNews, type NewsArticlePublic } from '../hooks/useNews';
import { usePerformanceMode, useBreakpoint, BREAKPOINTS } from '../hooks/useReducedMotion';
import { TransitionLink } from './TransitionLink';
import { SharedElement } from './motion/SharedElement';

const NewsModal = dynamic(() => import('./NewsModal').then((mod) => mod.NewsModal), {
    ssr: false,
    loading: () => null,
});

const futuraFontStack = 'Futura, "Futura PT", "Avenir Next", Avenir, "Century Gothic", sans-serif';

const News = () => {
    const { t } = useTranslation();
    const { articles, loading } = useNews(1, 10);
    const [selectedItem, setSelectedItem] = useState<NewsArticlePublic | null>(null);
    const sectionRef = useRef<HTMLElement>(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.2 });
    const { shouldReduceAnimations } = usePerformanceMode();
    const { width } = useBreakpoint();
    const getNewsLayoutKey = (article: NewsArticlePublic) =>
        `news-${article.slug || String(article.id)}`;

    const itemsPerView = width < BREAKPOINTS.SM ? 1 : width < BREAKPOINTS.LG ? 2 : 3;
    const maxIndex = Math.max(0, articles.length - itemsPerView);
    const [currentIndex, setCurrentIndex] = useState(0);

    useEffect(() => {
        setCurrentIndex(0);
    }, [articles.length]);

    const goToSlide = useCallback(
        (index: number) => {
            const wrappedIndex =
                maxIndex === 0 ? 0 : ((index % (maxIndex + 1)) + (maxIndex + 1)) % (maxIndex + 1);
            setCurrentIndex(wrappedIndex);
        },
        [maxIndex]
    );

    const goNext = useCallback(() => goToSlide(currentIndex + 1), [currentIndex, goToSlide]);
    const goPrev = useCallback(() => goToSlide(currentIndex - 1), [currentIndex, goToSlide]);

    return (
        <section
            id="aktualnosci"
            ref={sectionRef}
            className="py-0 bg-transparent relative overflow-hidden"
        >
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8 relative z-10">
                {/* Premium Header - Hero-style Glass Panel */}
                <motion.div
                    initial={shouldReduceAnimations ? false : { opacity: 0, y: 40 }}
                    animate={
                        shouldReduceAnimations ? undefined : isInView ? { opacity: 1, y: 0 } : {}
                    }
                    transition={
                        shouldReduceAnimations
                            ? undefined
                            : { duration: 0.8, ease: [0.22, 1, 0.36, 1] }
                    }
                    className="group relative max-w-[800px] mx-auto mb-16"
                >
                    {/* Layer 1: Outer glow */}
                    <div
                        className="absolute -inset-8 rounded-[3rem] blur-3xl group-hover:blur-[4rem] transition-all duration-700"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(206, 162, 119, 0.08) 50%, rgba(255, 255, 255, 0.05) 100%)',
                            opacity: '0.25',
                        }}
                    />

                    {/* Layer 2: Gradient border */}
                    <div className="absolute inset-0 rounded-[3rem] -z-10">
                        <div className="w-full h-full rounded-[3rem] p-px">
                            <div className="w-full h-full rounded-[3rem] bg-gradient-to-br from-white/35 via-white/12 to-white/25 dark:from-white/2 dark:via-white/08 dark:to-white/15" />
                        </div>
                    </div>

                    {/* Layer 3: Main glass panel */}
                    <div className="relative rounded-[3rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/10 dark:via-white/05 dark:to-white/08 backdrop-blur-[24px] shadow-2xl border border-white/20 dark:border-white/06 transition-all duration-500 overflow-hidden">
                        {/* Inner shimmer */}
                        <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-transparent opacity-35 pointer-events-none" />
                        <div className="absolute inset-0 rounded-[3rem] bg-gradient-to-br from-white/12 via-white/06 to-white/10 dark:from-white/04 dark:via-white/02 dark:to-white/03 backdrop-blur-[16px] opacity-45 pointer-events-none" />
                        <div className="absolute inset-0 rounded-[3rem] bg-gradient-to-tl from-white/10 via-transparent to-transparent opacity-2 pointer-events-none" />

                        <div className="relative z-10 p-6 md:p-8 lg:p-10">
                            {/* Top decorative lines */}
                            <motion.div
                                className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent"
                                initial={{ scaleX: 0 }}
                                animate={isInView ? { scaleX: 1 } : {}}
                                transition={{ duration: 1.2, delay: 0.1 }}
                            />
                            <motion.div
                                className="absolute top-0.5 inset-x-0 h-px bg-gradient-to-r from-transparent via-warm/12 to-transparent"
                                initial={{ scaleX: 0 }}
                                animate={isInView ? { scaleX: 1 } : {}}
                                transition={{ duration: 1.5, delay: 0.2 }}
                            />

                            <div className="space-y-6">
                                {/* Premium label — centered */}
                                <motion.p
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                                    transition={{ duration: 0.6, delay: 0.15 }}
                                    className="font-sans text-xs font-normal text-primary uppercase tracking-[0.08em] text-center"
                                >
                                    {t('news.label', 'Aktualności')}
                                </motion.p>

                                {/* Main title — centered */}
                                <motion.h2
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                                    transition={{
                                        duration: 0.6,
                                        delay: 0.25,
                                        ease: [0.22, 1, 0.36, 1],
                                    }}
                                    className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold text-foreground tracking-tight leading-tight text-center"
                                >
                                    {t('news.title')}
                                </motion.h2>

                                {/* Gradient divider */}
                                <motion.div
                                    className="flex justify-center"
                                    initial={{ opacity: 0, scaleX: 0 }}
                                    animate={isInView ? { opacity: 1, scaleX: 1 } : {}}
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

                                {/* Subtitle */}
                                <motion.p
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                                    transition={{ duration: 0.5, delay: 0.35 }}
                                    className="text-base sm:text-lg md:text-xl max-w-2xl mx-auto leading-relaxed font-light text-foreground/70 text-center"
                                >
                                    {t('news.subtitle', 'Najnowsze informacje z naszego centrum')}
                                </motion.p>

                                {/* CTA — centered */}
                                <motion.div
                                    className="flex justify-center pt-2"
                                    initial={{ opacity: 0, y: 15 }}
                                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                                    transition={{
                                        duration: 0.6,
                                        delay: 0.4,
                                        ease: [0.22, 1, 0.36, 1],
                                    }}
                                >
                                    <TransitionLink
                                        to="/aktualnosci"
                                        className="group/cta relative inline-flex items-center gap-2 px-8 py-3 rounded-full bg-gradient-to-r from-primary/8 via-primary/4 to-transparent text-foreground/70 font-medium tracking-[0.1em] text-sm uppercase border border-primary/20 hover:border-primary/40 backdrop-blur-sm transition-all duration-300"
                                    >
                                        <span style={{ fontFamily: futuraFontStack }}>
                                            {t('news.seeAll')}
                                        </span>
                                        <ArrowRight
                                            size={16}
                                            className="group-hover/cta:translate-x-1 transition-transform duration-300"
                                        />
                                        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover/cta:opacity-100 transition-opacity duration-300" />
                                    </TransitionLink>
                                </motion.div>

                                {/* Bottom decorative flourish */}
                                <motion.div
                                    className="flex justify-center"
                                    initial={{ opacity: 0 }}
                                    animate={isInView ? { opacity: 1 } : {}}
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
                                animate={isInView ? { scaleX: 1 } : {}}
                                transition={{ duration: 1.5, delay: 0.3 }}
                            />
                            <motion.div
                                className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent"
                                initial={{ scaleX: 0 }}
                                animate={isInView ? { scaleX: 1 } : {}}
                                transition={{ duration: 1.2, delay: 0.4 }}
                            />
                        </div>
                    </div>
                </motion.div>

                {/* News Cards Grid */}
                <LayoutGroup id="news-home-shared-elements">
                    {loading ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
                            {Array.from({ length: 3 }).map((_, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.1 }}
                                    className="animate-pulse bg-card rounded-3xl shadow-lg border border-primary/10 overflow-hidden"
                                >
                                    <div className="aspect-[4/3] bg-primary/5" />
                                    <div className="p-6 space-y-3">
                                        <div className="h-5 bg-primary/10 rounded w-3/4" />
                                        <div className="space-y-2">
                                            <div className="h-3 bg-primary/5 rounded w-full" />
                                            <div className="h-3 bg-primary/5 rounded w-2/3" />
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    ) : articles.length === 0 ? null : (
                        <div className="relative">
                            {/* Unified ambient glow — always-on, wraps every card as one continuous field */}
                            <div
                                className="absolute -inset-x-2 inset-y-0 rounded-[2.5rem] blur-3xl -z-10 pointer-events-none"
                                style={{
                                    background:
                                        'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(206, 162, 119, 0.08) 50%, rgba(255, 255, 255, 0.05) 100%)',
                                    opacity: '0.35',
                                }}
                            />
                            {/* Desktop side navigation */}
                            {articles.length > itemsPerView && (
                                <>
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
                                            <div className="absolute inset-0 rounded-full opacity-0 group-hover/nav:opacity-100 transition-opacity duration-300 -z-10 blur-md bg-gradient-to-r from-primary/20 to-accent/20" />
                                        </motion.button>
                                    </div>
                                </>
                            )}
                            <div className="overflow-hidden">
                                <motion.div
                                    className="flex"
                                    style={{
                                        transform: `translateX(-${currentIndex * (100 / itemsPerView)}%)`,
                                        transitionDuration: shouldReduceAnimations
                                            ? '0ms'
                                            : '500ms',
                                    }}
                                    transition={{ ease: [0.22, 1, 0.36, 1] }}
                                >
                                    {articles.map((article, index) => (
                                        <motion.article
                                            key={article.id}
                                            initial={
                                                shouldReduceAnimations
                                                    ? false
                                                    : { opacity: 0, y: 25 }
                                            }
                                            animate={
                                                shouldReduceAnimations
                                                    ? undefined
                                                    : isInView
                                                      ? { opacity: 1, y: 0 }
                                                      : {}
                                            }
                                            transition={
                                                shouldReduceAnimations
                                                    ? undefined
                                                    : {
                                                          duration: 0.6,
                                                          delay: 0.4 + index * 0.1,
                                                          ease: [0.22, 1, 0.36, 1],
                                                      }
                                            }
                                            className="flex-shrink-0 px-3 md:px-4 group relative cursor-pointer"
                                            style={{ width: `${100 / itemsPerView}%` }}
                                            onClick={() => setSelectedItem(article)}
                                        >
                                            {/* Card Layer 1: Outer glow */}
                                            <div
                                                className="absolute -inset-5 rounded-[2.5rem] blur-2xl group-hover:blur-3xl transition-all duration-500 -z-10"
                                                style={{
                                                    background:
                                                        'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(206, 162, 119, 0.08) 50%, rgba(255, 255, 255, 0.04) 100%)',
                                                    opacity: '0.2',
                                                }}
                                            />

                                            {/* Card Layer 2: Gradient border */}
                                            <div className="absolute inset-0 rounded-[2.5rem] -z-10">
                                                <div className="w-full h-full rounded-[2.5rem] p-px">
                                                    <div className="w-full h-full rounded-[2.5rem] bg-gradient-to-br from-white/30 via-white/10 to-white/20 dark:from-white/12 dark:via-white/05 dark:to-white/08" />
                                                </div>
                                            </div>

                                            {/* Card Layer 3: Main glass panel */}
                                            <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/08 dark:via-white/04 dark:to-white/06 backdrop-blur-[20px] shadow-lg border border-white/15 dark:border-white/05 group-hover:shadow-xl transition-all duration-500 h-full">
                                                {/* Inner shimmer */}
                                                <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-transparent opacity-25 pointer-events-none" />
                                                <div className="absolute inset-0 rounded-[2.5rem] bg-gradient-to-tl from-white/08 via-transparent to-transparent opacity-15 pointer-events-none" />

                                                <div className="relative z-10">
                                                    {/* Image */}
                                                    <div className="relative overflow-hidden rounded-t-[2.5rem] aspect-[4/3]">
                                                        {article.image_url && (
                                                            <SharedElement
                                                                layoutId={`news-image-${getNewsLayoutKey(article)}`}
                                                                className="w-full h-full"
                                                            >
                                                                <div className="w-full h-full transition-transform duration-500 group-hover:scale-[1.08]">
                                                                    <Image
                                                                        src={article.image_url}
                                                                        alt={article.title}
                                                                        className="w-full h-full object-cover"
                                                                        width={800}
                                                                        height={600}
                                                                        sizes="(max-width: 768px) 100vw, (max-width: 1280px) 33vw, 420px"
                                                                        quality={85}
                                                                        loading="lazy"
                                                                        unoptimized
                                                                    />
                                                                </div>
                                                            </SharedElement>
                                                        )}
                                                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

                                                        {/* Date badge */}
                                                        <div className="absolute bottom-4 left-4 flex items-center gap-2 text-xs font-medium bg-white/20 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/30">
                                                            <Calendar
                                                                size={12}
                                                                className="text-white/80"
                                                            />
                                                            <span className="text-white/90">
                                                                {article.published_at
                                                                    ? new Date(
                                                                          article.published_at
                                                                      ).toLocaleDateString(
                                                                          'pl-PL',
                                                                          {
                                                                              day: '2-digit',
                                                                              month: 'short',
                                                                              year: 'numeric',
                                                                          }
                                                                      )
                                                                    : ''}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Content */}
                                                    <div className="p-6 md:p-7">
                                                        <SharedElement
                                                            layoutId={`news-title-${getNewsLayoutKey(article)}`}
                                                        >
                                                            <h3 className="text-lg md:text-xl font-medium mb-3 text-foreground group-hover:text-primary transition-colors duration-300 line-clamp-2">
                                                                {article.title}
                                                            </h3>
                                                        </SharedElement>
                                                        <p className="text-sm leading-relaxed mb-5 text-foreground/60 line-clamp-3">
                                                            {article.excerpt}
                                                        </p>

                                                        {/* Read more indicator */}
                                                        <div className="flex items-center gap-2 text-sm font-medium text-primary">
                                                            <span className="opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                                                                {t('news.readMore')}
                                                            </span>
                                                            <ArrowRight
                                                                size={16}
                                                                className="group-hover:translate-x-1 transition-transform duration-300"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Corner accent */}
                                                <div className="absolute top-0 right-0 w-20 h-20 overflow-hidden pointer-events-none">
                                                    <div className="absolute top-1 right-1 w-10 h-10 rotate-45 translate-x-6 -translate-y-6 bg-gradient-to-br from-primary/10 to-transparent" />
                                                </div>
                                            </div>
                                        </motion.article>
                                    ))}
                                </motion.div>
                            </div>
                            {articles.length > itemsPerView && (
                                <div className="mt-4 flex items-center justify-center gap-3 md:hidden">
                                    <button
                                        type="button"
                                        onClick={goPrev}
                                        disabled={maxIndex === 0}
                                        className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white/25 shadow-sm backdrop-blur-sm transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-25"
                                        aria-label={t('a11y.previous', 'Poprzednie')}
                                    >
                                        <ChevronLeft size={16} className="text-foreground/60" />
                                    </button>
                                    <span className="text-xs tabular-nums text-foreground/40">
                                        {currentIndex + 1} / {maxIndex + 1}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={goNext}
                                        disabled={maxIndex === 0}
                                        className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white/25 shadow-sm backdrop-blur-sm transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-25"
                                        aria-label={t('a11y.next', 'Następne')}
                                    >
                                        <ChevronRight size={16} className="text-foreground/60" />
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {selectedItem && (
                        <NewsModal
                            article={selectedItem}
                            sharedLayoutKey={getNewsLayoutKey(selectedItem)}
                            onClose={() => setSelectedItem(null)}
                        />
                    )}
                </LayoutGroup>
            </div>
        </section>
    );
};

export default News;
