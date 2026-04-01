'use client';
import { logger } from '@/lib/client-logger';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { OptimizedImage } from './OptimizedImage';
import { adminApi, type Procedure } from '../services/adminApi';
import { fetchWithRetry } from '../utils/fetchWithRetry';
import { TransitionLink } from './TransitionLink';

/* ─── Design tokens aligned with FuturisticHeroPanel / IntroGlassPanel ──── */

const SECTION_DECORATIVE_LINE_GRADIENT =
    'linear-gradient(90deg, transparent 0%, rgba(174, 145, 157, 0.45) 12%, rgba(174, 145, 159, 0.45) 24%, rgba(151, 124, 137, 0.45) 36%, rgba(143, 116, 129, 0.45) 48%, rgba(134, 104, 119, 0.45) 60%, rgba(119, 82, 98, 0.45) 72%, rgba(91, 59, 74, 0.45) 84%, rgba(63, 33, 46, 0.45) 92%, transparent 100%)';

const SECTION_DECORATIVE_DOT_COLOR = 'rgba(119, 82, 98, 0.35)';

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
            canScrollPrev: maxIndex > 0,
            canScrollNext: maxIndex > 0,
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
            // Wrap around for infinite loop
            const nextIndex =
                maxIndex === 0
                    ? 0
                    : ((targetIndex % (maxIndex + 1)) + (maxIndex + 1)) % (maxIndex + 1);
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
                canScrollPrev: maxIndex > 0,
                canScrollNext: maxIndex > 0,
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
            logger.error('Failed to load featured procedures:', { error: error });
            setLoadError(true);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <section className="py-0 bg-transparent relative z-10">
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
            <section className="py-0 bg-transparent relative z-10">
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
        <section className="py-0 bg-transparent relative z-10">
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
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 30 }}
                    whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
                    viewport={prefersReducedMotion ? undefined : { once: true }}
                    transition={
                        prefersReducedMotion
                            ? undefined
                            : { duration: 0.8, ease: [0.22, 0.61, 0.36, 1] }
                    }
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
                        className="relative overflow-hidden rounded-[2rem]"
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
                            style={{ background: SECTION_DECORATIVE_LINE_GRADIENT }}
                        />
                        {/* Bottom decorative rule */}
                        <div
                            aria-hidden
                            className="absolute bottom-0 inset-x-0 h-px pointer-events-none"
                            style={{ background: SECTION_DECORATIVE_LINE_GRADIENT }}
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
                            <div className="space-y-8">
                                {/* Tag with plum decorative lines */}
                                <div className="flex items-center justify-center gap-3">
                                    <div
                                        className="h-px w-8"
                                        style={{ background: SECTION_DECORATIVE_LINE_GRADIENT }}
                                    />
                                    <span
                                        className="font-sans text-xs font-medium uppercase"
                                        style={{
                                            letterSpacing: '0.22em',
                                            color: 'rgba(46, 25, 43, 0.55)',
                                        }}
                                    >
                                        {t('home.recommended.tag')}
                                    </span>
                                    <div
                                        className="h-px w-8"
                                        style={{ background: SECTION_DECORATIVE_LINE_GRADIENT }}
                                    />
                                </div>

                                <h3
                                    className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-tight text-center"
                                    style={{ color: 'rgb(119, 82, 98)' }}
                                >
                                    {t('home.recommended.title.regular')}{' '}
                                    <span style={{ color: 'rgb(119, 82, 98)' }}>
                                        {t('home.recommended.title.highlight')}
                                    </span>
                                </h3>

                                {/* Plum decorative divider */}
                                <motion.div
                                    className="flex justify-center"
                                    initial={{ opacity: 0, scaleX: 0 }}
                                    whileInView={{ opacity: 1, scaleX: 1 }}
                                    viewport={{ once: true }}
                                    transition={{
                                        duration: 0.5,
                                        delay: 0.3,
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

                                <p
                                    className="text-base sm:text-lg md:text-xl max-w-2xl mx-auto leading-relaxed font-light text-center"
                                    style={{ color: 'rgba(46, 25, 43, 0.70)' }}
                                >
                                    {t('home.recommended.subtitle')}
                                </p>

                                {/* Bottom ornament — diamond dot motif */}
                                <motion.div
                                    className="flex justify-center pt-2"
                                    initial={{ opacity: 0 }}
                                    whileInView={{ opacity: 1 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.4, delay: 0.5 }}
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
                                            style={{ background: SECTION_DECORATIVE_DOT_COLOR }}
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

                <p className="mb-4 text-sm text-foreground/50">
                    {t('home.recommended.count', {
                        count: procedures.length,
                        defaultValue: `${procedures.length} polecanych zabiegów`,
                    })}
                </p>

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
                                <button
                                    type="button"
                                    onClick={() =>
                                        scrollToIndex(carouselState.activeIndex - scrollStep)
                                    }
                                    disabled={!carouselState.canScrollPrev}
                                    className="group/nav relative flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-white/30 shadow-lg backdrop-blur-md transition-all duration-300 hover:bg-white/50 disabled:cursor-not-allowed disabled:opacity-30"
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
                                </button>
                            </div>

                            <div className="absolute -right-4 top-1/2 z-20 hidden -translate-y-1/2 md:block">
                                <button
                                    type="button"
                                    onClick={() =>
                                        scrollToIndex(carouselState.activeIndex + scrollStep)
                                    }
                                    disabled={!carouselState.canScrollNext}
                                    className="group/nav relative flex h-12 w-12 items-center justify-center rounded-full border border-white/40 bg-white/30 shadow-lg backdrop-blur-md transition-all duration-300 hover:bg-white/50 disabled:cursor-not-allowed disabled:opacity-30"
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
                                </button>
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
                                        to={`/zabiegi/${procedure.slug}`}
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
