'use client';
import { logger } from '@/lib/client-logger';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Star, Award } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { OptimizedImage } from './OptimizedImage';
import type { Procedure } from '@/services/adminApi/types';
import { getFeaturedProcedures } from '@/services/publicApiClient';
import { fetchWithRetry } from '../utils/fetchWithRetry';
import { domBatch, type DomBatchHandle } from '@/lib/performance/domBatch';
import {
    trackProcedureCardClick,
    trackConsultationCta,
    trackProcedureHoverStart,
    setupImpressionObserver,
} from '@/lib/analytics/featuredProceduresTracking';

/* ─── Design tokens — canonical FuturisticHeroPanel palette ─────────────────
   Plum scale: rgb(63,33,46) → rgb(119,82,98) → rgb(174,145,157)
   Glass surface: rgba(255,253,250,0.78) warm off-white beige
   ─────────────────────────────────────────────────────────────────────────── */

const HERO_EASE: [number, number, number, number] = [0.22, 0.61, 0.36, 1];

const SECTION_DECORATIVE_LINE_GRADIENT =
    'linear-gradient(90deg, transparent 0%, rgba(174, 145, 157, 0.45) 12%, rgba(174, 145, 159, 0.45) 24%, rgba(151, 124, 137, 0.45) 36%, rgba(143, 116, 129, 0.45) 48%, rgba(134, 104, 119, 0.45) 60%, rgba(119, 82, 98, 0.45) 72%, rgba(91, 59, 74, 0.45) 84%, rgba(63, 33, 46, 0.45) 92%, transparent 100%)';

const SECTION_DECORATIVE_DOT_COLOR = 'rgba(119, 82, 98, 0.42)';

/** Plum-scale gradient border — 0.75 opacity per DESIGN.md canonical border-stroke token */
const PLUM_BORDER_GRADIENT =
    'linear-gradient(148deg, rgba(91, 59, 74, 0.75) 0%, rgba(119, 82, 98, 0.75) 18%, rgba(151, 124, 137, 0.75) 38%, rgba(174, 145, 157, 0.75) 50%, rgba(151, 124, 137, 0.75) 62%, rgba(134, 104, 119, 0.75) 82%, rgba(63, 33, 46, 0.75) 100%)';

/** Warm off-white beige glass — matches FuturisticHeroPanel main surface */
const WARM_GLASS_BG =
    'linear-gradient(160deg, rgba(255, 253, 250, 0.78) 0%, rgba(252, 248, 242, 0.74) 45%, rgba(250, 245, 238, 0.70) 100%)';

/** Luminescence halo — layer 2 of the 6-layer DESIGN.md glass model (champagne + plum) */
const LUMINESCENCE_HALO =
    'radial-gradient(ellipse at 35% 30%, rgba(206, 163, 120, 0.22) 0%, transparent 60%), ' +
    'radial-gradient(ellipse at 75% 75%, rgba(119, 82, 98, 0.16) 0%, transparent 55%)';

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

/* ─── Mask-based plum gradient border ───────────────────────────────────── */

const PlumBorder = ({
    opacity,
    thickness = '1px',
    radius = '2rem',
    className = '',
}: {
    opacity: number;
    thickness?: string;
    radius?: string;
    className?: string;
}) => (
    <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 ${className}`}
        style={{
            borderRadius: radius,
            padding: thickness,
            background: PLUM_BORDER_GRADIENT,
            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
            opacity,
        }}
    />
);

/* ─── Trust Badge Component ──────────────────────────────────────────────── */

interface ProcedureCardBadgeProps {
    variant: 'popular' | 'recommended' | 'expert';
    t: (key: string, defaultValue?: string) => string;
}

const ProcedureCardBadge = ({ variant, t }: ProcedureCardBadgeProps) => {
    const badgeConfig = {
        popular: {
            icon: Star,
            label: t('badges.popular', 'Popularne'),
            gradient: 'linear-gradient(135deg, rgba(206, 163, 120, 0.92) 0%, rgba(184, 132, 90, 0.88) 100%)',
            textColor: '#FFFDFA',
        },
        recommended: {
            icon: Award,
            label: t('badges.recommended', 'Polecane'),
            gradient: 'linear-gradient(135deg, rgba(119, 82, 98, 0.88) 0%, rgba(91, 59, 74, 0.84) 100%)',
            textColor: '#FFFDFA',
        },
        expert: {
            icon: Award,
            label: t('badges.expert', 'Ekspert'),
            gradient: 'linear-gradient(135deg, rgba(119, 82, 98, 0.88) 0%, rgba(91, 59, 74, 0.84) 100%)',
            textColor: '#FFFDFA',
        },
    };

    const config = badgeConfig[variant];
    const Icon = config.icon;

    return (
        <div
            className="absolute top-4 left-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-sans font-medium uppercase tracking-wider"
            style={{
                background: config.gradient,
                color: config.textColor,
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                boxShadow: '0 2px 8px rgba(0,0,0,0.12), 0 1px 0 rgba(255,255,255,0.3) inset',
                border: '1px solid rgba(255,255,255,0.2)',
            }}
        >
            <Icon size={12} strokeWidth={2} />
            <span>{config.label}</span>
        </div>
    );
};

/* ─── Skeleton Card ───────────────────────────────────────────────────────── */

const ProcedureSkeletonCard = () => (
    <div className="relative animate-pulse">
        <PlumBorder opacity={0.3} />
        <div
            className="relative overflow-hidden rounded-[2rem]"
            style={{
                background: WARM_GLASS_BG,
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '1px solid rgba(206, 163, 120, 0.12)',
                boxShadow: '0 1px 0 rgba(255,255,255,0.85) inset, 0 4px 18px rgba(0,0,0,0.04)',
            }}
        >
            <div className="h-56 bg-primary/5 sm:h-72" />
            <div className="space-y-3 p-6 sm:p-7">
                <div className="h-5 w-3/4 rounded bg-primary/[0.08]" />
                <div className="space-y-2 pt-1">
                    <div className="h-3 w-full rounded bg-primary/5" />
                    <div className="h-3 w-5/6 rounded bg-primary/5" />
                </div>
                <div className="mt-4 h-3 w-1/4 rounded bg-primary/[0.06]" />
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
    const activationRef = useRef<HTMLElement | null>(null);
    const carouselRef = useRef<HTMLDivElement | null>(null);
    const [isActivated, setIsActivated] = useState(false);
    const [carouselState, setCarouselState] = useState({
        activeIndex: 0,
        itemsPerView: 1,
        canScrollPrev: false,
        canScrollNext: false,
    });

    // Cached per-card offsetLeft values. Populated inside a single rAF read phase
    // after DOM mutations settle, so scroll handlers never trigger a synchronous
    // layout to find the active slide. Refreshed on resize / procedures change.
    const cardOffsetsRef = useRef<number[]>([]);
    const pendingSyncRef = useRef<DomBatchHandle | null>(null);

    // Tracking refs for CRO analytics (System 18)
    const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
    const impressionCleanups = useRef<(() => void)[]>([]);
    const hoverCleanupRefs = useRef<Map<number, () => void>>(new Map());

    const refreshCardGeometry = useCallback(() => {
        const container = carouselRef.current;
        if (!container) {
            cardOffsetsRef.current = [];
            return;
        }
        const cards = container.querySelectorAll<HTMLElement>(
            '[data-featured-procedure-card="true"]'
        );
        const offsets: number[] = new Array(cards.length);
        for (let index = 0; index < cards.length; index += 1) {
            offsets[index] = cards[index].offsetLeft;
        }
        cardOffsetsRef.current = offsets;
    }, []);

    const syncCarouselState = useCallback(() => {
        pendingSyncRef.current?.cancel();
        pendingSyncRef.current = domBatch.measureThenMutate(
            () => {
                const container = carouselRef.current;
                if (!container) return null;

                const offsets = cardOffsetsRef.current;
                if (offsets.length === 0) {
                    return {
                        empty: true as const,
                    };
                }

                const viewportWidth = container.clientWidth || window.innerWidth;
                const scrollLeft = container.scrollLeft;
                const itemsPerView = getItemsPerView(viewportWidth);
                const maxIndex = Math.max(0, offsets.length - itemsPerView);

                let nearestIndex = 0;
                let nearestDistance = Number.POSITIVE_INFINITY;
                for (let index = 0; index < offsets.length; index += 1) {
                    const distance = Math.abs(offsets[index] - scrollLeft);
                    if (distance < nearestDistance) {
                        nearestDistance = distance;
                        nearestIndex = index;
                    }
                }

                return {
                    empty: false as const,
                    activeIndex: Math.min(nearestIndex, maxIndex),
                    itemsPerView,
                    maxIndex,
                };
            },
            (measured) => {
                if (!measured) return;
                if (measured.empty) {
                    setCarouselState({
                        activeIndex: 0,
                        itemsPerView: 1,
                        canScrollPrev: false,
                        canScrollNext: false,
                    });
                    return;
                }
                setCarouselState({
                    activeIndex: measured.activeIndex,
                    itemsPerView: measured.itemsPerView,
                    canScrollPrev: measured.maxIndex > 0,
                    canScrollNext: measured.maxIndex > 0,
                });
            }
        );
    }, []);

    const scrollToIndex = useCallback(
        (targetIndex: number) => {
            const container = carouselRef.current;
            if (!container) {
                return;
            }

            const offsets = cardOffsetsRef.current;
            if (offsets.length === 0) {
                return;
            }

            const maxIndex = Math.max(0, offsets.length - carouselState.itemsPerView);
            const nextIndex =
                maxIndex === 0
                    ? 0
                    : ((targetIndex % (maxIndex + 1)) + (maxIndex + 1)) % (maxIndex + 1);
            const targetOffset = offsets[nextIndex];
            if (typeof targetOffset !== 'number') {
                return;
            }

            domBatch.mutate(() => {
                setCarouselPosition(
                    container,
                    targetOffset,
                    prefersReducedMotion ? 'auto' : 'smooth'
                );
            });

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
        const el = activationRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') {
            setIsActivated(true);
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    setIsActivated(true);
                    observer.disconnect();
                }
            },
            { rootMargin: '300px 0px 300px 0px', threshold: 0 }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!isActivated) return;
        loadFeaturedProcedures();
    }, [currentLang, isActivated]);

    useEffect(() => {
        const container = carouselRef.current;
        if (!container || procedures.length === 0) {
            return;
        }

        // One rAF-read pass captures geometry after any mutations that preceded us.
        const geometryHandle = domBatch.measure(() => {
            refreshCardGeometry();
            syncCarouselState();
        });

        const handleScroll = () => {
            syncCarouselState();
        };

        const handleResize = () => {
            domBatch.measure(() => {
                refreshCardGeometry();
                syncCarouselState();
            });
        };

        container.addEventListener('scroll', handleScroll, { passive: true });
        window.addEventListener('resize', handleResize);

        let resizeObserver: ResizeObserver | null = null;
        if (typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver(() => {
                domBatch.measure(() => {
                    refreshCardGeometry();
                    syncCarouselState();
                });
            });
            resizeObserver.observe(container);
        }

        return () => {
            geometryHandle.cancel();
            pendingSyncRef.current?.cancel();
            container.removeEventListener('scroll', handleScroll);
            window.removeEventListener('resize', handleResize);
            resizeObserver?.disconnect();
        };
    }, [procedures.length, refreshCardGeometry, syncCarouselState]);

    useEffect(() => {
        const container = carouselRef.current;
        if (!container) {
            return;
        }

        const handle = domBatch.mutate(() => {
            setCarouselPosition(container, 0, 'auto');
            domBatch.measure(() => {
                refreshCardGeometry();
                syncCarouselState();
            });
        });

        return () => {
            handle.cancel();
        };
    }, [procedures, refreshCardGeometry, syncCarouselState]);

    // Setup impression tracking for analytics (System 18)
    useEffect(() => {
        // Cleanup previous observers
        impressionCleanups.current.forEach((cleanup) => cleanup());
        impressionCleanups.current = [];

        // Setup new observers for each card
        cardRefs.current.forEach((cardEl, index) => {
            const procedure = procedures[index];
            if (!cardEl || !procedure) return;

            const cleanup = setupImpressionObserver(cardEl, {
                slug: procedure.slug,
                name: procedure.name,
                index,
            });
            impressionCleanups.current[index] = cleanup;
        });

        return () => {
            impressionCleanups.current.forEach((cleanup) => cleanup());
            impressionCleanups.current = [];
        };
    }, [procedures]);

    const loadFeaturedProcedures = async () => {
        setLoadError(false);
        setLoading(true);
        try {
            const response = await fetchWithRetry(() => getFeaturedProcedures(currentLang));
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
            <section ref={activationRef} className="py-0 bg-transparent relative z-10">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-7 mt-8">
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
            <section ref={activationRef} className="py-0 bg-transparent relative z-10">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                    <div className="flex flex-col items-center justify-center py-16 gap-5">
                        <p className="text-sm" style={{ color: 'rgba(46, 25, 43, 0.45)' }}>
                            {t('errors.loadFailed', 'Nie udało się załadować zabiegów.')}
                        </p>
                        <button
                            onClick={loadFeaturedProcedures}
                            className="px-6 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] rounded-full transition-all duration-300 hover:shadow-md"
                            style={{
                                background: WARM_GLASS_BG,
                                border: '1px solid rgba(119, 82, 98, 0.28)',
                                color: 'rgb(119, 82, 98)',
                                backdropFilter: 'blur(12px)',
                            }}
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
        <section ref={activationRef} className="py-0 bg-transparent relative z-10">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                <style>{`
                    .featured-procedures-scrollbar {
                        scrollbar-width: none;
                        -ms-overflow-style: none;
                    }
                    .featured-procedures-scrollbar::-webkit-scrollbar {
                        display: none;
                    }
                    .fp-card-cover-link::before {
                        content: '';
                        position: absolute;
                        inset: 0;
                        border-radius: 2rem;
                        z-index: 1;
                    }
                    .fp-card-cta {
                        position: relative;
                        z-index: 2;
                    }
                    @keyframes fp-glass-shimmer {
                        0%   { background-position: -200% center; }
                        100% { background-position:  200% center; }
                    }
                    .featured-card-shimmer {
                        background: linear-gradient(
                            120deg,
                            transparent 20%,
                            rgba(206, 163, 120, 0.4) 36%,
                            rgba(255, 253, 250, 0.6) 42%,
                            rgba(206, 163, 120, 0.4) 48%,
                            transparent 64%
                        );
                        background-size: 200% 100%;
                        animation: fp-glass-shimmer 6s ease-in-out infinite;
                        opacity: 0.035;
                    }
                `}</style>

                {/* ── Section header ─────────────────────────────────────── */}
                <motion.div
                    className="relative w-full mb-10 sm:mb-12"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 30 }}
                    whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
                    viewport={prefersReducedMotion ? undefined : { once: true }}
                    transition={
                        prefersReducedMotion ? undefined : { duration: 0.8, ease: HERO_EASE }
                    }
                >
                    {/* Plum mask-border */}
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-0"
                        style={{
                            borderRadius: '2rem',
                            padding: '5px',
                            background: PLUM_BORDER_GRADIENT,
                            WebkitMask:
                                'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                            WebkitMaskComposite: 'xor',
                            maskComposite: 'exclude',
                            zIndex: 10,
                        }}
                    />

                    {/* Warm glass panel */}
                    <div
                        className="relative overflow-hidden rounded-[2rem]"
                        style={{
                            background: WARM_GLASS_BG,
                            backdropFilter: 'blur(32px) saturate(1.6) brightness(1.02)',
                            WebkitBackdropFilter: 'blur(32px) saturate(1.6) brightness(1.02)',
                            border: '1px solid rgba(206, 163, 120, 0.18)',
                            boxShadow:
                                '0 1px 0 rgba(255,255,255,0.88) inset, 0 6px 28px rgba(0,0,0,0.05)',
                            zIndex: 2,
                        }}
                    >
                        {/* Top plum rule */}
                        <div
                            aria-hidden
                            className="absolute top-0 inset-x-0 h-px pointer-events-none"
                            style={{ background: SECTION_DECORATIVE_LINE_GRADIENT }}
                        />
                        {/* Bottom plum rule */}
                        <div
                            aria-hidden
                            className="absolute bottom-0 inset-x-0 h-px pointer-events-none"
                            style={{ background: SECTION_DECORATIVE_LINE_GRADIENT }}
                        />
                        {/* Inner radial highlight */}
                        <div
                            aria-hidden
                            className="absolute inset-0 rounded-[2rem] pointer-events-none"
                            style={{
                                background:
                                    'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.15) 0%, transparent 60%)',
                            }}
                        />

                        <div className="relative z-10 p-8 md:p-10 lg:p-12">
                            <div className="space-y-7">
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

                                {/* Title */}
                                <h3
                                    className="font-script text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight leading-tight text-center"
                                    style={{ color: 'rgb(119, 82, 98)' }}
                                >
                                    {t('home.recommended.title.regular')}{' '}
                                    <span style={{ color: 'rgb(119, 82, 98)' }}>
                                        {t('home.recommended.title.highlight')}
                                    </span>
                                </h3>

                                {/* Plum divider */}
                                <motion.div
                                    className="flex justify-center"
                                    initial={{ opacity: 0, scaleX: 0 }}
                                    whileInView={{ opacity: 1, scaleX: 1 }}
                                    viewport={{ once: true }}
                                    transition={{
                                        duration: 0.5,
                                        delay: 0.3,
                                        ease: HERO_EASE,
                                    }}
                                    style={{ transformOrigin: 'center center' }}
                                >
                                    <div
                                        className="h-[1px] w-24 rounded-full"
                                        style={{
                                            background:
                                                'linear-gradient(90deg, transparent 0%, rgba(119, 82, 98, 0.5) 25%, rgba(91, 59, 74, 0.7) 50%, rgba(119, 82, 98, 0.5) 75%, transparent 100%)',
                                        }}
                                    />
                                </motion.div>

                                {/* Subtitle */}
                                <p
                                    className="text-base sm:text-lg max-w-2xl mx-auto leading-relaxed font-light text-center"
                                    style={{ color: 'rgba(46, 25, 43, 0.70)' }}
                                >
                                    {t('home.recommended.subtitle')}
                                </p>

                                {/* Diamond ornament */}
                                <motion.div
                                    className="flex justify-center"
                                    initial={{ opacity: 0 }}
                                    whileInView={{ opacity: 1 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.4, delay: 0.5 }}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <div
                                            className="h-px w-8"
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
                                            className="h-px w-8"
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

                {/* ── Carousel ──────────────────────────────────────────── */}
                <div className="relative">
                    {/* Ambient glow — plum palette, no violet */}
                    <div
                        aria-hidden
                        className="absolute -inset-x-2 inset-y-0 rounded-[2.5rem] blur-3xl -z-10 pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(119, 82, 98, 0.07) 0%, rgba(206, 162, 119, 0.05) 50%, rgba(255, 253, 250, 0.03) 100%)',
                            opacity: 0.6,
                        }}
                    />

                    {showNavigation && (
                        <>
                            {/* Edge fades */}
                            <div
                                className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-12 sm:block"
                                style={{
                                    background:
                                        'linear-gradient(to right, rgba(255,253,250,0.12) 0%, transparent 100%)',
                                }}
                            />
                            <div
                                className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-12 sm:block"
                                style={{
                                    background:
                                        'linear-gradient(to left, rgba(255,253,250,0.12) 0%, transparent 100%)',
                                }}
                            />

                            {/* Desktop — prev */}
                            <div className="absolute -left-5 top-1/2 z-20 hidden -translate-y-1/2 md:block">
                                <button
                                    type="button"
                                    onClick={() =>
                                        scrollToIndex(carouselState.activeIndex - scrollStep)
                                    }
                                    disabled={!carouselState.canScrollPrev}
                                    className="group/nav relative flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-25"
                                    style={{
                                        background: WARM_GLASS_BG,
                                        backdropFilter: 'blur(16px)',
                                        WebkitBackdropFilter: 'blur(16px)',
                                        border: '1px solid rgba(206, 163, 120, 0.2)',
                                        boxShadow:
                                            '0 2px 12px rgba(46, 25, 43, 0.07), 0 1px 0 rgba(255,255,255,0.9) inset',
                                    }}
                                    aria-label={t(
                                        'home.recommended.previous',
                                        'Poprzednie polecane zabiegi'
                                    )}
                                    aria-controls="featured-procedures-carousel"
                                >
                                    {/* Plum hover border */}
                                    <div
                                        aria-hidden
                                        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/nav:opacity-100"
                                        style={{
                                            borderRadius: '50%',
                                            padding: '1px',
                                            background: PLUM_BORDER_GRADIENT,
                                            WebkitMask:
                                                'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                                            WebkitMaskComposite: 'xor',
                                            maskComposite: 'exclude',
                                        }}
                                    />
                                    <ChevronLeft
                                        size={17}
                                        strokeWidth={1.5}
                                        style={{ color: 'rgba(46, 25, 43, 0.5)' }}
                                        className="transition-colors duration-300 group-hover/nav:text-[rgb(119,82,98)]"
                                    />
                                </button>
                            </div>

                            {/* Desktop — next */}
                            <div className="absolute -right-5 top-1/2 z-20 hidden -translate-y-1/2 md:block">
                                <button
                                    type="button"
                                    onClick={() =>
                                        scrollToIndex(carouselState.activeIndex + scrollStep)
                                    }
                                    disabled={!carouselState.canScrollNext}
                                    className="group/nav relative flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-25"
                                    style={{
                                        background: WARM_GLASS_BG,
                                        backdropFilter: 'blur(16px)',
                                        WebkitBackdropFilter: 'blur(16px)',
                                        border: '1px solid rgba(206, 163, 120, 0.2)',
                                        boxShadow:
                                            '0 2px 12px rgba(46, 25, 43, 0.07), 0 1px 0 rgba(255,255,255,0.9) inset',
                                    }}
                                    aria-label={t(
                                        'home.recommended.next',
                                        'Następne polecane zabiegi'
                                    )}
                                    aria-controls="featured-procedures-carousel"
                                >
                                    <div
                                        aria-hidden
                                        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/nav:opacity-100"
                                        style={{
                                            borderRadius: '50%',
                                            padding: '1px',
                                            background: PLUM_BORDER_GRADIENT,
                                            WebkitMask:
                                                'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                                            WebkitMaskComposite: 'xor',
                                            maskComposite: 'exclude',
                                        }}
                                    />
                                    <ChevronRight
                                        size={17}
                                        strokeWidth={1.5}
                                        style={{ color: 'rgba(46, 25, 43, 0.5)' }}
                                        className="transition-colors duration-300 group-hover/nav:text-[rgb(119,82,98)]"
                                    />
                                </button>
                            </div>
                        </>
                    )}

                    {/* Scroll track */}
                    <div
                        ref={carouselRef}
                        id="featured-procedures-carousel"
                        data-bp="featured-procedures-carousel"
                        className="featured-procedures-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 sm:gap-7 pointer-events-auto"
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
                                ref={(el) => { cardRefs.current[index] = el; }}
                                data-featured-procedure-card="true"
                                className="w-[85%] shrink-0 snap-start sm:w-[calc(50%-0.875rem)] lg:w-[calc((100%-3.5rem)/3)] 2xl:w-[calc((100%-5.25rem)/4)]"
                            >
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{
                                        delay: index * 0.07,
                                        duration: 0.55,
                                        ease: HERO_EASE,
                                    }}
                                    className="h-full"
                                >
                                    <article
                                        className="group relative flex h-full flex-col transition-transform duration-500 sm:hover:scale-[1.02]"
                                        onMouseEnter={() => {
                                            const cleanup = trackProcedureHoverStart(
                                                procedure.slug,
                                                procedure.name,
                                                index
                                            );
                                            hoverCleanupRefs.current.set(index, cleanup);
                                        }}
                                        onMouseLeave={() => {
                                            const cleanup = hoverCleanupRefs.current.get(index);
                                            if (cleanup) {
                                                cleanup();
                                                hoverCleanupRefs.current.delete(index);
                                            }
                                        }}
                                    >
                                        {/* Layer 1 & 2: Ambient glow + luminescence halo */}
                                        <div
                                            aria-hidden
                                            className="pointer-events-none absolute -inset-3 rounded-[2.5rem] -z-10 blur-2xl opacity-0 transition-opacity duration-700 group-hover:opacity-100"
                                            style={{ background: LUMINESCENCE_HALO }}
                                        />

                                        {/* Layer 3: Plum glass border frame */}
                                        <div
                                            aria-hidden
                                            className="pointer-events-none absolute inset-0 rounded-[2rem] opacity-60 transition-opacity duration-500 group-hover:opacity-100"
                                            style={{
                                                padding: '1px',
                                                background: PLUM_BORDER_GRADIENT,
                                                WebkitMask:
                                                    'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                                                WebkitMaskComposite: 'xor',
                                                maskComposite: 'exclude',
                                                zIndex: 2,
                                            }}
                                        />

                                        {/* Layer 4: Main frosted glass body */}
                                        <div
                                            className="relative flex h-full flex-col overflow-hidden rounded-[2rem] transition-shadow duration-500 group-hover:shadow-[0_16px_48px_rgba(46,25,43,0.11),0_4px_16px_rgba(119,82,98,0.07),0_1px_0_rgba(255,255,255,0.92)_inset]"
                                            style={{
                                                background: WARM_GLASS_BG,
                                                backdropFilter:
                                                    'blur(28px) saturate(1.65) brightness(1.02)',
                                                WebkitBackdropFilter:
                                                    'blur(28px) saturate(1.65) brightness(1.02)',
                                                border: '1px solid rgba(206, 163, 120, 0.18)',
                                                boxShadow:
                                                    '0 1px 0 rgba(255,255,255,0.92) inset, 0 8px 32px rgba(0,0,0,0.05)',
                                            }}
                                        >
                                            {/* Decorative top plum rule */}
                                            <div
                                                aria-hidden
                                                className="absolute top-0 inset-x-0 h-px pointer-events-none z-10"
                                                style={{
                                                    background: SECTION_DECORATIVE_LINE_GRADIENT,
                                                }}
                                            />

                                            {/* Layer 5: Inner glass gradient */}
                                            <div
                                                aria-hidden
                                                className="pointer-events-none absolute inset-0 z-[9] rounded-[2rem]"
                                                style={{
                                                    background:
                                                        'linear-gradient(160deg, rgba(255,253,250,0.14) 0%, rgba(255,255,255,0.04) 40%, transparent 70%)',
                                                }}
                                            />

                                            {/* Layer 6: Radial highlight bloom */}
                                            <div
                                                aria-hidden
                                                className="pointer-events-none absolute inset-0 z-[9] rounded-[2rem]"
                                                style={{
                                                    background:
                                                        'radial-gradient(ellipse at 50% -5%, rgba(255,255,255,0.22) 0%, transparent 55%)',
                                                }}
                                            />

                                            {/* Glass shimmer — continuous ambient motion */}
                                            <div
                                                aria-hidden
                                                className="featured-card-shimmer pointer-events-none absolute inset-0 z-[8] rounded-[2rem]"
                                            />

                                            {/* Trust Badge — show for first 2 items */}
                                            {index < 2 && (
                                                <ProcedureCardBadge
                                                    variant={index === 0 ? 'popular' : 'recommended'}
                                                    t={t}
                                                />
                                            )}

                                            {/* Image */}
                                            <div className="relative z-20 block h-56 shrink-0 overflow-hidden sm:h-72">
                                                <OptimizedImage
                                                    src={
                                                        procedure.image_url ||
                                                        (
                                                            procedure as Procedure & {
                                                                imageUrl?: string;
                                                            }
                                                        ).imageUrl ||
                                                        '/images/procedures/general.png'
                                                    }
                                                    alt={procedure.name}
                                                    priority={index < 2}
                                                    decoding="async"
                                                    width="800"
                                                    height="600"
                                                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                                                />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/15 to-transparent" />
                                                <div
                                                    aria-hidden
                                                    className="absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100 pointer-events-none"
                                                    style={{
                                                        background:
                                                            'linear-gradient(120deg, transparent 25%, rgba(255,253,250,0.12) 40%, rgba(206,163,120,0.10) 50%, rgba(255,253,250,0.12) 60%, transparent 75%)',
                                                        backgroundSize: '200% 100%',
                                                    }}
                                                />
                                            </div>

                                            {/* Content */}
                                            <div className="flex flex-1 flex-col p-6 sm:p-7">
                                                {/* Title — stretched cover-link source (::before covers card) */}
                                                <h4
                                                    className="mb-3 text-xl leading-snug tracking-tight sm:text-2xl"
                                                    style={{
                                                        fontFamily:
                                                            "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif",
                                                    }}
                                                >
                                                    <Link
                                                        href={`/${currentLang}/zabiegi/${procedure.slug}`}
                                                        prefetch={index < 2}
                                                        className="fp-card-cover-link transition-colors duration-300 group-hover:text-[rgb(119,82,98)] focus-visible:outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-[rgb(119,82,98)] focus-visible:ring-offset-2"
                                                        style={{ color: 'rgba(46, 25, 43, 0.88)' }}
                                                        onClick={() => {
                                                            try {
                                                                trackProcedureCardClick({
                                                                    procedureSlug: procedure.slug,
                                                                    procedureName: procedure.name,
                                                                    positionIndex: index,
                                                                    ctaType: 'detail',
                                                                    viewportPosition:
                                                                        index < carouselState.itemsPerView
                                                                            ? 'above-fold'
                                                                            : 'below-fold',
                                                                });
                                                            } catch {
                                                                // Silent fail
                                                            }
                                                        }}
                                                    >
                                                        {procedure.name}
                                                    </Link>
                                                </h4>

                                                {/* Expanding plum underline on hover */}
                                                <div
                                                    className="mb-4 h-px w-8 transition-all duration-500 group-hover:w-14"
                                                    style={{
                                                        background:
                                                            'linear-gradient(to right, rgba(119, 82, 98, 0.55), transparent)',
                                                    }}
                                                />

                                                {/* Description */}
                                                <p
                                                    className="mb-5 line-clamp-2 text-sm leading-relaxed"
                                                    style={{
                                                        color: 'rgba(46, 25, 43, 0.50)',
                                                        fontFamily:
                                                            "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif",
                                                    }}
                                                >
                                                    {procedure.description ||
                                                        t('home.recommended.defaultDescription')}
                                                </p>

                                                {/* Dual CTA Row */}
                                                <div className="mt-auto flex items-stretch gap-2 fp-card-cta">
                                                    {/* Primary CTA: View Details */}
                                                    <Link
                                                        href={`/${currentLang}/zabiegi/${procedure.slug}`}
                                                        prefetch={index < 2}
                                                        className="fp-card-cta group/cta flex flex-1 items-center justify-between gap-2 px-4 py-3 rounded-xl transition-all duration-300 hover:bg-[rgba(119,82,98,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(119,82,98)] focus-visible:ring-offset-1"
                                                        style={{
                                                            background: 'rgba(255,255,255,0.45)',
                                                            border: '1px solid rgba(206,163,120,0.22)',
                                                        }}
                                                        onClick={() => {
                                                            try {
                                                                trackProcedureCardClick({
                                                                    procedureSlug: procedure.slug,
                                                                    procedureName: procedure.name,
                                                                    positionIndex: index,
                                                                    ctaType: 'detail',
                                                                    viewportPosition:
                                                                        index < carouselState.itemsPerView
                                                                            ? 'above-fold'
                                                                            : 'below-fold',
                                                                });
                                                            } catch {
                                                                // Silent fail
                                                            }
                                                        }}
                                                    >
                                                        <span
                                                            className="font-sans text-[11px] font-medium uppercase tracking-[0.14em]"
                                                            style={{ color: 'rgb(119, 82, 98)' }}
                                                        >
                                                            {t('buttons.seeMore', 'Szczegóły zabiegu')}
                                                        </span>
                                                        <ArrowRight
                                                            size={14}
                                                            strokeWidth={1.75}
                                                            className="transition-transform duration-300 group-hover/cta:translate-x-1"
                                                            style={{ color: 'rgb(119, 82, 98)' }}
                                                        />
                                                    </Link>

                                                    {/* Secondary CTA: Consultation */}
                                                    <Link
                                                        href={`/${currentLang}/konsultacja`}
                                                        className="fp-card-cta group/consult flex items-center justify-center px-3 py-3 rounded-xl transition-all duration-300 hover:bg-[rgba(119,82,98,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(119,82,98)] focus-visible:ring-offset-1"
                                                        style={{
                                                            background:
                                                                'linear-gradient(135deg, rgba(206,163,120,0.14) 0%, rgba(119,82,98,0.07) 100%)',
                                                            border: '1px solid rgba(119,82,98,0.18)',
                                                        }}
                                                        aria-label={`${t('buttons.consultation', 'Doradztwo')} — ${procedure.name}`}
                                                        onClick={() => {
                                                            try {
                                                                trackConsultationCta(
                                                                    procedure.slug,
                                                                    procedure.name,
                                                                    index,
                                                                    'featured_card'
                                                                );
                                                            } catch {
                                                                // Silent fail
                                                            }
                                                        }}
                                                    >
                                                        <CalendarDays
                                                            size={14}
                                                            strokeWidth={1.75}
                                                            className="transition-all duration-300 group-hover/consult:scale-110"
                                                            style={{ color: 'rgb(119, 82, 98)' }}
                                                        />
                                                    </Link>
                                                </div>
                                            </div>
                                        </div>
                                    </article>
                                </motion.div>
                            </div>
                        ))}
                    </div>

                    {/* Mobile navigation — dot indicators */}
                    {showNavigation && (
                        <div className="mt-6 flex items-center justify-center gap-5 md:hidden">
                            <motion.button
                                type="button"
                                onClick={() =>
                                    scrollToIndex(carouselState.activeIndex - scrollStep)
                                }
                                disabled={!carouselState.canScrollPrev}
                                className="flex h-9 w-9 items-center justify-center rounded-full transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-20"
                                style={{
                                    background: WARM_GLASS_BG,
                                    border: '1px solid rgba(206, 163, 120, 0.2)',
                                    boxShadow: '0 1px 0 rgba(255,255,255,0.85) inset',
                                }}
                                whileTap={{ scale: 0.92 }}
                                aria-label={t('home.recommended.previous', 'Poprzednie')}
                                aria-controls="featured-procedures-carousel"
                            >
                                <ChevronLeft
                                    size={15}
                                    strokeWidth={1.5}
                                    style={{ color: 'rgba(46, 25, 43, 0.5)' }}
                                />
                            </motion.button>

                            {/* Dot indicators */}
                            <div
                                role="tablist"
                                aria-label={t(
                                    'home.recommended.carouselRegion',
                                    'Nawigacja karuzeli'
                                )}
                                className="flex items-center gap-1.5"
                            >
                                {Array.from({
                                    length: Math.min(procedures.length, 8),
                                }).map((_, i) => (
                                    <button
                                        key={i}
                                        role="tab"
                                        aria-selected={i === carouselState.activeIndex}
                                        aria-label={`${t('home.recommended.procedure', 'Zabieg')} ${i + 1}`}
                                        onClick={() => scrollToIndex(i)}
                                        className="transition-all duration-300"
                                        style={{
                                            width: i === carouselState.activeIndex ? '20px' : '6px',
                                            height: '4px',
                                            borderRadius: '2px',
                                            background:
                                                i === carouselState.activeIndex
                                                    ? 'rgb(119, 82, 98)'
                                                    : 'rgba(119, 82, 98, 0.22)',
                                        }}
                                    />
                                ))}
                            </div>

                            <motion.button
                                type="button"
                                onClick={() =>
                                    scrollToIndex(carouselState.activeIndex + scrollStep)
                                }
                                disabled={!carouselState.canScrollNext}
                                className="flex h-9 w-9 items-center justify-center rounded-full transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-20"
                                style={{
                                    background: WARM_GLASS_BG,
                                    border: '1px solid rgba(206, 163, 120, 0.2)',
                                    boxShadow: '0 1px 0 rgba(255,255,255,0.85) inset',
                                }}
                                whileTap={{ scale: 0.92 }}
                                aria-label={t('home.recommended.next', 'Następne')}
                                aria-controls="featured-procedures-carousel"
                            >
                                <ChevronRight
                                    size={15}
                                    strokeWidth={1.5}
                                    style={{ color: 'rgba(46, 25, 43, 0.5)' }}
                                />
                            </motion.button>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
};

export default FeaturedProcedures;
