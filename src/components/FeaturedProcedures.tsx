'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { OptimizedImage } from './OptimizedImage';
import { adminApi, type Procedure } from '../services/adminApi';
import { fetchWithRetry } from '../utils/fetchWithRetry';
import { TransitionLink } from './TransitionLink';

const getItemsPerView = (width: number) => {
    if (width >= 1536) return 4;
    if (width >= 1024) return 3;
    if (width >= 640) return 2;
    return 1;
};

const getScrollStep = (itemsPerView: number) => Math.max(1, itemsPerView - 1);

const setCarouselPosition = (
    container: HTMLDivElement,
    left: number,
    behavior: ScrollBehavior = 'smooth'
) => {
    if (typeof container.scrollTo === 'function') {
        container.scrollTo({ left, behavior });
        return;
    }

    container.scrollLeft = left;
};

const ProcedureSkeletonCard = () => (
    <div className="relative animate-pulse">
        <div className="absolute inset-0 rounded-[2rem] p-px">
            <div
                className="h-full w-full rounded-[2rem]"
                style={{
                    background:
                        'linear-gradient(135deg, rgba(255,255,255,0.3) 0%, rgba(206,162,119,0.15) 50%, rgba(255,255,255,0.3) 100%)',
                }}
            />
        </div>
        <div
            className="relative z-10 overflow-hidden rounded-[2rem]"
            style={{
                background:
                    'linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.12) 100%)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
            }}
        >
            <div className="h-48 bg-primary/5 sm:h-64" />
            <div className="space-y-3 p-4 sm:p-6">
                <div className="h-5 w-3/4 rounded-lg bg-primary/8" />
                <div className="space-y-2">
                    <div className="h-3 w-full rounded bg-primary/5" />
                    <div className="h-3 w-5/6 rounded bg-primary/5" />
                </div>
                <div className="mt-2 h-4 w-1/3 rounded bg-primary/8" />
            </div>
        </div>
    </div>
);

const FeaturedProcedures = () => {
    const { t, i18n } = useTranslation();
    const prefersReducedMotion = useReducedMotion();
    const currentLang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const carouselRef = useRef<HTMLDivElement | null>(null);
    const [carouselState, setCarouselState] = useState({
        activeIndex: 0,
        itemsPerView: 1,
        canScrollPrev: false,
        canScrollNext: false,
    });

    const syncCarouselState = useCallback(() => {
        const container = carouselRef.current;
        if (!container) {
            return;
        }

        const cards = Array.from(
            container.querySelectorAll<HTMLElement>('[data-featured-procedure-card="true"]')
        );

        if (cards.length === 0) {
            setCarouselState({
                activeIndex: 0,
                itemsPerView: 1,
                canScrollPrev: false,
                canScrollNext: false,
            });
            return;
        }

        const viewportWidth = container.clientWidth || window.innerWidth;
        const itemsPerView = getItemsPerView(viewportWidth);
        const maxIndex = Math.max(0, cards.length - itemsPerView);

        let nearestIndex = 0;
        let nearestDistance = Number.POSITIVE_INFINITY;

        cards.forEach((card, index) => {
            const distance = Math.abs(card.offsetLeft - container.scrollLeft);
            if (distance < nearestDistance) {
                nearestDistance = distance;
                nearestIndex = index;
            }
        });

        const activeIndex = Math.min(nearestIndex, maxIndex);

        setCarouselState({
            activeIndex,
            itemsPerView,
            canScrollPrev: activeIndex > 0,
            canScrollNext: activeIndex < maxIndex,
        });
    }, []);

    const scrollToIndex = useCallback(
        (targetIndex: number) => {
            const container = carouselRef.current;
            if (!container) {
                return;
            }

            const cards = Array.from(
                container.querySelectorAll<HTMLElement>('[data-featured-procedure-card="true"]')
            );
            if (cards.length === 0) {
                return;
            }

            const maxIndex = Math.max(0, cards.length - carouselState.itemsPerView);
            const nextIndex = Math.max(0, Math.min(targetIndex, maxIndex));
            const targetCard = cards[nextIndex];

            if (!targetCard) {
                return;
            }

            setCarouselPosition(
                container,
                targetCard.offsetLeft,
                prefersReducedMotion ? 'auto' : 'smooth'
            );

            setCarouselState((previous) => ({
                ...previous,
                activeIndex: nextIndex,
                canScrollPrev: nextIndex > 0,
                canScrollNext: nextIndex < maxIndex,
            }));
        },
        [carouselState.itemsPerView, prefersReducedMotion]
    );

    useEffect(() => {
        loadFeaturedProcedures();
    }, [currentLang]);

    useEffect(() => {
        const container = carouselRef.current;
        if (!container || procedures.length === 0) {
            return;
        }

        let frame = 0;

        const handleScroll = () => {
            cancelAnimationFrame(frame);
            frame = window.requestAnimationFrame(syncCarouselState);
        };

        const handleResize = () => {
            syncCarouselState();
        };

        container.addEventListener('scroll', handleScroll, { passive: true });
        window.addEventListener('resize', handleResize);
        syncCarouselState();

        return () => {
            cancelAnimationFrame(frame);
            container.removeEventListener('scroll', handleScroll);
            window.removeEventListener('resize', handleResize);
        };
    }, [procedures.length, syncCarouselState]);

    useEffect(() => {
        const container = carouselRef.current;
        if (!container) {
            return;
        }

        setCarouselPosition(container, 0, 'auto');
        const frame = window.requestAnimationFrame(() => {
            syncCarouselState();
        });

        return () => {
            window.cancelAnimationFrame(frame);
        };
    }, [procedures, syncCarouselState]);

    const loadFeaturedProcedures = async () => {
        setLoadError(false);
        setLoading(true);
        try {
            const response = await fetchWithRetry(() =>
                adminApi.getFeaturedProcedures(undefined, currentLang)
            );
            setProcedures(response.data || []);
        } catch (error) {
            console.error('Failed to load featured procedures:', error);
            setLoadError(true);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <section className="py-6 bg-transparent relative z-10">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8 mt-8">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <ProcedureSkeletonCard key={i} />
                        ))}
                    </div>
                </div>
            </section>
        );
    }

    if (loadError) {
        return (
            <section className="py-6 bg-transparent relative z-10">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                    <div className="flex flex-col items-center justify-center py-12 gap-4">
                        <p className="text-muted-foreground text-sm">
                            {t('errors.loadFailed', 'Nie udało się załadować zabiegów.')}
                        </p>
                        <button
                            onClick={loadFeaturedProcedures}
                            className="px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary/90 transition-colors"
                        >
                            {t('buttons.retry', 'Spróbuj ponownie')}
                        </button>
                    </div>
                </div>
            </section>
        );
    }

    if (procedures.length === 0) {
        return null;
    }

    const showNavigation = procedures.length > carouselState.itemsPerView;
    const scrollStep = getScrollStep(carouselState.itemsPerView);

    return (
        <section className="py-6 bg-transparent relative z-10">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                <style>{`
                    .featured-procedures-scrollbar {
                        scrollbar-width: none;
                        -ms-overflow-style: none;
                    }

                    .featured-procedures-scrollbar::-webkit-scrollbar {
                        display: none;
                    }
                `}</style>

                <motion.div
                    className="relative group w-full mb-6 sm:mb-8"
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                >
                    <div
                        className="absolute -inset-6 rounded-[3rem] blur-3xl group-hover:blur-[4rem] transition-all duration-700 -z-10"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(206, 162, 119, 0.08) 50%, rgba(255, 255, 255, 0.05) 100%)',
                            opacity: '0.25',
                        }}
                    />

                    <div className="absolute inset-0 rounded-[3rem] -z-10">
                        <div className="w-full h-full rounded-[3rem] p-px">
                            <div className="w-full h-full rounded-[3rem] bg-gradient-to-br from-white/35 via-white/12 to-white/25 dark:from-white/2 dark:via-white/08 dark:to-white/15" />
                        </div>
                    </div>

                    <div className="relative overflow-hidden rounded-[3rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/08 dark:via-white/04 dark:to-white/06 backdrop-blur-[20px] shadow-2xl border border-white/15 dark:border-white/05 group-hover:shadow-xl transition-all duration-500">
                        <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-transparent opacity-20 pointer-events-none" />
                        <div className="absolute inset-0 rounded-[3rem] bg-gradient-to-tl from-white/10 via-transparent to-transparent opacity-15 pointer-events-none" />

                        <div className="relative z-10 p-6 md:p-8 lg:p-10">
                            <div className="space-y-8">
                                <div className="relative">
                                    <motion.div
                                        className="h-[2px] w-56 sm:w-64 mx-auto mb-2"
                                        style={{
                                            background:
                                                'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 22%, var(--line-color-2-hex) 78%, transparent 100%)',
                                            transformOrigin: 'center',
                                        }}
                                        initial={{ scaleX: 0, opacity: 0 }}
                                        whileInView={{ scaleX: 1, opacity: 1 }}
                                        viewport={{ once: true }}
                                        transition={{
                                            duration: 0.95,
                                            delay: 0.2,
                                            ease: [0.22, 1, 0.36, 1],
                                        }}
                                    />
                                    <motion.div
                                        className="h-px w-44 sm:w-52 mx-auto"
                                        style={{
                                            background:
                                                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.7) 50%, transparent 100%)',
                                            transformOrigin: 'center',
                                        }}
                                        initial={{ scaleX: 0, opacity: 0 }}
                                        whileInView={{ scaleX: 1, opacity: 0.8 }}
                                        viewport={{ once: true }}
                                        transition={{
                                            duration: 1.1,
                                            delay: 0.28,
                                            ease: [0.22, 1, 0.36, 1],
                                        }}
                                    />
                                    <motion.div
                                        className="absolute left-1/2 -translate-x-1/2 -bottom-1.5 h-2 w-2 rounded-full bg-primary/35 shadow-[0_0_16px_rgba(139,92,246,0.35)]"
                                        initial={{ scale: 0, opacity: 0 }}
                                        whileInView={{ scale: 1, opacity: 1 }}
                                        viewport={{ once: true }}
                                        transition={{ duration: 0.5, delay: 0.42 }}
                                    />
                                </div>

                                <p className="font-sans text-xs font-normal text-primary uppercase tracking-[0.08em] text-center">
                                    {t('home.recommended.tag')}
                                </p>

                                <h3 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold text-foreground tracking-tight leading-tight text-center">
                                    {t('home.recommended.title.regular')}{' '}
                                    <span className="text-foreground">
                                        {t('home.recommended.title.highlight')}
                                    </span>
                                </h3>

                                <p className="text-base sm:text-lg md:text-xl max-w-2xl mx-auto leading-relaxed font-light text-foreground/70 text-center">
                                    {t('home.recommended.subtitle')}
                                </p>

                                <div className="relative pt-2">
                                    <motion.div
                                        className="h-[2px] w-56 sm:w-64 mx-auto mb-2"
                                        style={{
                                            background:
                                                'linear-gradient(90deg, transparent 0%, var(--line-color-2-hex) 22%, var(--line-color-1-hex) 78%, transparent 100%)',
                                            transformOrigin: 'center',
                                        }}
                                        initial={{ scaleX: 0, opacity: 0 }}
                                        whileInView={{ scaleX: 1, opacity: 1 }}
                                        viewport={{ once: true }}
                                        transition={{
                                            duration: 0.95,
                                            delay: 0.32,
                                            ease: [0.22, 1, 0.36, 1],
                                        }}
                                    />
                                    <motion.div
                                        className="h-px w-44 sm:w-52 mx-auto"
                                        style={{
                                            background:
                                                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.55) 50%, transparent 100%)',
                                            transformOrigin: 'center',
                                        }}
                                        initial={{ scaleX: 0, opacity: 0 }}
                                        whileInView={{ scaleX: 1, opacity: 0.75 }}
                                        viewport={{ once: true }}
                                        transition={{
                                            duration: 1.1,
                                            delay: 0.4,
                                            ease: [0.22, 1, 0.36, 1],
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>

                <p className="mb-4 text-sm text-foreground/50">
                    {t('home.recommended.count', {
                        count: procedures.length,
                        defaultValue: `${procedures.length} polecanych zabiegów`,
                    })}
                </p>

                <div className="relative">
                    {showNavigation && (
                        <>
                            {/* Glass edge fades */}
                            <div
                                className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-16 sm:block"
                                style={{
                                    background:
                                        'linear-gradient(to right, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.04) 40%, transparent 100%)',
                                }}
                            />
                            <div
                                className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-16 sm:block"
                                style={{
                                    background:
                                        'linear-gradient(to left, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.04) 40%, transparent 100%)',
                                }}
                            />

                            {/* Desktop side navigation */}
                            <div className="absolute -left-4 top-1/2 z-20 hidden -translate-y-1/2 md:block">
                                <motion.button
                                    type="button"
                                    onClick={() =>
                                        scrollToIndex(carouselState.activeIndex - scrollStep)
                                    }
                                    disabled={!carouselState.canScrollPrev}
                                    className="group/nav relative flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-white/30 shadow-lg backdrop-blur-md transition-all duration-300 hover:bg-white/50 disabled:cursor-not-allowed disabled:opacity-30"
                                    whileHover={{ scale: 1.08 }}
                                    whileTap={{ scale: 0.95 }}
                                    aria-label={t(
                                        'home.recommended.previous',
                                        'Poprzednie polecane zabiegi'
                                    )}
                                    aria-controls="featured-procedures-carousel"
                                >
                                    <ChevronLeft
                                        size={20}
                                        className="text-foreground/70 transition-colors duration-200 group-hover/nav:text-foreground"
                                    />
                                    <div className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-primary/20 to-accent/20 opacity-0 blur-md transition-opacity duration-300 group-hover/nav:opacity-100" />
                                </motion.button>
                            </div>

                            <div className="absolute -right-4 top-1/2 z-20 hidden -translate-y-1/2 md:block">
                                <motion.button
                                    type="button"
                                    onClick={() =>
                                        scrollToIndex(carouselState.activeIndex + scrollStep)
                                    }
                                    disabled={!carouselState.canScrollNext}
                                    className="group/nav relative flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-white/30 shadow-lg backdrop-blur-md transition-all duration-300 hover:bg-white/50 disabled:cursor-not-allowed disabled:opacity-30"
                                    whileHover={{ scale: 1.08 }}
                                    whileTap={{ scale: 0.95 }}
                                    aria-label={t(
                                        'home.recommended.next',
                                        'Następne polecane zabiegi'
                                    )}
                                    aria-controls="featured-procedures-carousel"
                                >
                                    <ChevronRight
                                        size={20}
                                        className="text-foreground/70 transition-colors duration-200 group-hover/nav:text-foreground"
                                    />
                                    <div className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-primary/20 to-accent/20 opacity-0 blur-md transition-opacity duration-300 group-hover/nav:opacity-100" />
                                </motion.button>
                            </div>
                        </>
                    )}

                    <div
                        ref={carouselRef}
                        id="featured-procedures-carousel"
                        data-bp="featured-procedures-carousel"
                        className="featured-procedures-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 sm:gap-8"
                        role="region"
                        aria-label={t(
                            'home.recommended.carouselRegion',
                            'Karuzela polecanych zabiegów'
                        )}
                        style={{ scrollBehavior: prefersReducedMotion ? 'auto' : 'smooth' }}
                    >
                        {procedures.map((procedure, index) => (
                            <div
                                key={procedure.id}
                                data-featured-procedure-card="true"
                                className="w-[85%] shrink-0 snap-start sm:w-[calc(50%-1rem)] lg:w-[calc((100%-2rem)/3)] 2xl:w-[calc((100%-6rem)/4)]"
                            >
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ delay: index * 0.08 }}
                                >
                                    <TransitionLink
                                        to={`/zabiegi#${procedure.slug}`}
                                        className="group relative block h-full transition-transform duration-300 active:scale-[0.98] sm:hover:scale-[1.02]"
                                    >
                                        {/* Layer 0: Ambient glow */}
                                        <div
                                            className="absolute -inset-3 rounded-[2.5rem] blur-2xl opacity-[0.10] transition-all duration-700 group-hover:opacity-[0.22]"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg, var(--beige-iris-hex, #ede8f5) 0%, var(--beige-cashmere-hex, #f0e8ef) 50%, var(--beige-richest-hex, #cea277) 100%)',
                                            }}
                                        />
                                        {/* Layer 1: Purple/gold glow */}
                                        <div
                                            className="absolute -inset-0.5 rounded-[2.1rem] blur-lg opacity-[0.15] transition-all duration-500 group-hover:opacity-[0.4]"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg, rgba(206, 162, 119, 0.35) 0%, rgba(45, 32, 44, 0.25) 100%)',
                                            }}
                                        />
                                        {/* Layer 2: Gradient border frame */}
                                        <div className="absolute inset-0 rounded-[2rem] p-px">
                                            <div
                                                className="h-full w-full rounded-[2rem] transition-all duration-500"
                                                style={{
                                                    background:
                                                        'linear-gradient(135deg, rgba(255,255,255,0.35) 0%, rgba(206,162,119,0.2) 50%, rgba(255,255,255,0.35) 100%)',
                                                }}
                                            />
                                        </div>
                                        {/* Layer 3: Main glass panel */}
                                        <div
                                            className="relative z-10 h-full overflow-hidden rounded-[2rem] transition-shadow duration-500 group-hover:shadow-2xl"
                                            style={{
                                                background:
                                                    'linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.15) 50%, rgba(255,255,255,0.22) 100%)',
                                                backdropFilter: 'blur(20px)',
                                                WebkitBackdropFilter: 'blur(20px)',
                                                boxShadow:
                                                    '0 15px 35px -10px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.35)',
                                            }}
                                        >
                                            {/* Layer 4: Radial highlights */}
                                            <div
                                                className="pointer-events-none absolute inset-0 z-20 rounded-[2rem]"
                                                style={{
                                                    background:
                                                        'radial-gradient(ellipse at 30% 0%, rgba(255,255,255,0.25) 0%, transparent 50%), radial-gradient(ellipse at 70% 100%, rgba(206, 162, 119, 0.08) 0%, transparent 40%)',
                                                }}
                                            />
                                            {/* Image */}
                                            <div className="relative h-48 overflow-hidden sm:h-64">
                                                <OptimizedImage
                                                    src={
                                                        procedure.image_url ||
                                                        '/images/procedures/default.png'
                                                    }
                                                    alt={procedure.name}
                                                    priority={index < 2}
                                                    decoding="async"
                                                    width="800"
                                                    height="600"
                                                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                                                />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/15 to-transparent" />
                                                {/* Shimmer on hover */}
                                                <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                                            </div>
                                            {/* Content */}
                                            <div className="relative z-10 flex h-[calc(100%-12rem)] flex-col p-4 sm:h-[calc(100%-16rem)] sm:p-6">
                                                <h4 className="mb-2 text-lg leading-tight text-foreground transition-colors duration-300 group-hover:text-primary sm:mb-3 sm:text-xl sm:font-normal">
                                                    {procedure.name}
                                                </h4>
                                                <p className="mb-3 line-clamp-3 text-sm leading-relaxed text-foreground/60 sm:mb-4">
                                                    {procedure.description ||
                                                        t('home.recommended.defaultDescription')}
                                                </p>
                                                <div className="mt-auto flex items-center gap-2 text-sm font-medium text-primary transition-all duration-300 group-hover:gap-4">
                                                    {t('buttons.seeMore')} <ArrowRight size={16} />
                                                </div>
                                            </div>
                                        </div>
                                    </TransitionLink>
                                </motion.div>
                            </div>
                        ))}
                    </div>

                    {/* Mobile navigation */}
                    {showNavigation && (
                        <div className="mt-4 flex items-center justify-center gap-3 md:hidden">
                            <motion.button
                                type="button"
                                onClick={() =>
                                    scrollToIndex(carouselState.activeIndex - scrollStep)
                                }
                                disabled={!carouselState.canScrollPrev}
                                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white/25 shadow-sm backdrop-blur-sm transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-25"
                                whileTap={{ scale: 0.92 }}
                                aria-label={t('home.recommended.previous', 'Poprzednie')}
                                aria-controls="featured-procedures-carousel"
                            >
                                <ChevronLeft size={16} className="text-foreground/60" />
                            </motion.button>
                            <span className="text-xs tabular-nums text-foreground/40">
                                {carouselState.activeIndex + 1} / {procedures.length}
                            </span>
                            <motion.button
                                type="button"
                                onClick={() =>
                                    scrollToIndex(carouselState.activeIndex + scrollStep)
                                }
                                disabled={!carouselState.canScrollNext}
                                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white/25 shadow-sm backdrop-blur-sm transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-25"
                                whileTap={{ scale: 0.92 }}
                                aria-label={t('home.recommended.next', 'Następne')}
                                aria-controls="featured-procedures-carousel"
                            >
                                <ChevronRight size={16} className="text-foreground/60" />
                            </motion.button>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
};

export default FeaturedProcedures;
