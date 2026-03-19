'use client';

import { useMemo } from 'react';
import { useAdaptivePerformance, type AdaptivePerformanceState } from './useAdaptivePerformance';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export interface PricelistAnimationConfig {
    perf: AdaptivePerformanceState;

    /** Category card entrance */
    categoryEntrance: (index: number) => {
        initial: Record<string, number>;
        whileInView: Record<string, number>;
        viewport: { once: boolean; margin: string };
        transition: Record<string, number | number[]>;
    };

    /** Procedure row entrance */
    procedureEntrance: (
        catIndex: number,
        procIndex: number
    ) => {
        initial: Record<string, number>;
        whileInView: Record<string, number>;
        viewport: { once: boolean };
        transition: Record<string, number | number[]>;
    };

    /** Hover effect for procedure rows */
    procedureHover?: {
        scale?: number;
        transition?: {
            duration?: number;
            ease?: [number, number, number, number];
        };
    };

    /** Expand/collapse transition config */
    expandTransition?: {
        duration?: number;
        ease?: [number, number, number, number];
    };

    /** Glassmorphism classes (adaptive) */
    glassClasses: {
        card: string;
        cardInner: string;
        backdrop: string;
    };

    /** GPU acceleration style for animated containers */
    gpuStyle: React.CSSProperties;

    /** Whether to render ambient glow layers */
    showGlowLayers: boolean;

    /** Whether to render decorative gradient lines */
    showDecorativeLines: boolean;

    /** Scroll preload margin for IntersectionObserver */
    preloadMargin: string;
}

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const LUXURY_EASE = [0.22, 1, 0.36, 1];
const GPU_STYLE: React.CSSProperties = {
    willChange: 'transform, opacity',
    transform: 'translateZ(0)',
    backfaceVisibility: 'hidden',
};
const NO_GPU_STYLE: React.CSSProperties = {};

/* ------------------------------------------------------------------ */
/*  Hook                                                               */
/* ------------------------------------------------------------------ */

export function usePricelistAnimations(): PricelistAnimationConfig {
    const perf = useAdaptivePerformance();

    return useMemo<PricelistAnimationConfig>(() => {
        const { disableAnimations, enableGlowEffects, enableHoverEffects, enableStagger } = perf;
        const scale = perf.durationScale;

        /* ---- Category entrance ---- */
        const categoryEntrance = (index: number) => {
            if (disableAnimations) {
                return {
                    initial: { opacity: 1, y: 0 },
                    whileInView: { opacity: 1, y: 0 },
                    viewport: { once: true, margin: '0px' },
                    transition: { duration: 0, delay: 0, ease: LUXURY_EASE },
                };
            }

            return {
                initial: { opacity: 0, y: 40 },
                whileInView: { opacity: 1, y: 0 },
                viewport: { once: true, margin: '-50px' },
                transition: {
                    duration: 0.7 * scale,
                    delay: enableStagger ? Math.min(index, 8) * 0.08 : 0,
                    ease: LUXURY_EASE,
                },
            };
        };

        /* ---- Procedure row entrance ---- */
        const procedureEntrance = (catIndex: number, procIndex: number) => {
            if (disableAnimations) {
                return {
                    initial: { opacity: 1, x: 0 },
                    whileInView: { opacity: 1, x: 0 },
                    viewport: { once: true },
                    transition: { duration: 0, delay: 0, ease: LUXURY_EASE },
                };
            }

            const clampedProc = Math.min(procIndex, perf.maxAnimatedElements);
            const delay = enableStagger
                ? Math.min(catIndex, 8) * 0.08 + clampedProc * 0.04 + 0.25
                : 0;

            return {
                initial: { opacity: 0, x: 16 },
                whileInView: { opacity: 1, x: 0 },
                viewport: { once: true },
                transition: {
                    duration: 0.45 * scale,
                    delay,
                    ease: LUXURY_EASE,
                },
            };
        };

        /* ---- Hover ---- */
        const procedureHover = enableHoverEffects
            ? { scale: 1.003, transition: { duration: 0.2 } }
            : undefined;

        /* ---- Expand/collapse ---- */
        const expandTransition: {
            duration: number;
            ease: [number, number, number, number];
        } = {
            duration: disableAnimations ? 0 : 0.3 * scale,
            ease: LUXURY_EASE as [number, number, number, number],
        };

        /* ---- Glassmorphism classes ---- */
        const glassClasses = (() => {
            switch (perf.quality) {
                case 'ultra':
                case 'high':
                    return {
                        card: 'bg-gradient-to-br from-white/20 via-white/10 to-white/25 dark:from-white/8 dark:via-white/4 dark:to-white/12 backdrop-blur-2xl border border-white/20 dark:border-white/10 shadow-2xl',
                        cardInner: 'bg-gradient-to-br from-white/45 via-white/30 to-white/40',
                        backdrop: 'backdrop-blur-2xl',
                    };
                case 'medium':
                    return {
                        card: 'bg-gradient-to-br from-white/15 via-white/8 to-white/20 backdrop-blur-xl border border-white/15 shadow-xl',
                        cardInner: 'bg-gradient-to-br from-white/35 via-white/20 to-white/30',
                        backdrop: 'backdrop-blur-xl',
                    };
                case 'low':
                default:
                    return {
                        card: 'bg-white/10 border border-white/10 shadow-lg',
                        cardInner: 'bg-white/20',
                        backdrop: '',
                    };
            }
        })();

        /* ---- GPU style ---- */
        const gpuStyle = perf.useGPUAcceleration ? GPU_STYLE : NO_GPU_STYLE;

        /* ---- Preload margin ---- */
        const preloadMargin =
            perf.quality === 'ultra' || perf.quality === 'high' ? '200px' : '100px';

        return {
            perf,
            categoryEntrance,
            procedureEntrance,
            procedureHover,
            expandTransition,
            glassClasses,
            gpuStyle,
            showGlowLayers: enableGlowEffects,
            showDecorativeLines: !disableAnimations,
            preloadMargin,
        };
    }, [perf]);
}
