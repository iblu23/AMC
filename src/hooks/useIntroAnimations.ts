'use client';

import { useMemo } from 'react';
import { useAdaptivePerformance } from './useAdaptivePerformance';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export interface IntroAnimationConfig {
    /** Whether animations are fully disabled */
    disableAnimations: boolean;
    /** Duration multiplier */
    durationScale: number;
    /** Whether glow layers should render */
    showGlowLayers: boolean;
    /** GPU acceleration style for animated containers */
    gpuStyle: React.CSSProperties;
    /** Create an intro entrance config (fade-up) */
    entrance: (delay?: number) => {
        initial: Record<string, number>;
        whileInView: Record<string, number>;
        viewport: { once: boolean };
        transition: { duration: number; delay: number; ease: [number, number, number, number] };
    };
    /** Scale-in entrance for logo */
    scaleEntrance: (delay?: number) => {
        initial: Record<string, number>;
        whileInView: Record<string, number>;
        viewport: { once: boolean };
        transition: { duration: number; delay: number };
    };
    /** Horizontal scale entrance for decorative line */
    lineEntrance: (delay?: number) => {
        initial: Record<string, number>;
        whileInView: Record<string, number>;
        viewport: { once: boolean };
        transition: { duration: number; delay: number };
    };
    /** Fade-only entrance for bottom ornament */
    fadeEntrance: (delay?: number) => {
        initial: Record<string, number>;
        whileInView: Record<string, number>;
        viewport: { once: boolean };
        transition: { duration: number; delay: number };
    };
}

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const GPU_STYLE: React.CSSProperties = {
    willChange: 'transform, opacity',
    transform: 'translateZ(0)',
    backfaceVisibility: 'hidden',
};
const NO_GPU_STYLE: React.CSSProperties = {};

/* ------------------------------------------------------------------ */
/*  Hook                                                               */
/* ------------------------------------------------------------------ */

export function useIntroAnimations(): IntroAnimationConfig {
    const perf = useAdaptivePerformance();

    return useMemo<IntroAnimationConfig>(() => {
        const { disableAnimations, enableGlowEffects, useGPUAcceleration } = perf;
        const scale = perf.durationScale;

        const entrance = (delay = 0) => {
            if (disableAnimations) {
                return {
                    initial: { opacity: 1, y: 0 },
                    whileInView: { opacity: 1, y: 0 },
                    viewport: { once: true },
                    transition: { duration: 0, delay: 0, ease: LUXURY_EASE },
                };
            }
            return {
                initial: { opacity: 0, y: 35 },
                whileInView: { opacity: 1, y: 0 },
                viewport: { once: true },
                transition: {
                    duration: 0.8 * scale,
                    delay: delay * scale,
                    ease: LUXURY_EASE,
                },
            };
        };

        const scaleEntrance = (delay = 0.15) => {
            if (disableAnimations) {
                return {
                    initial: { opacity: 1, scale: 1 },
                    whileInView: { opacity: 1, scale: 1 },
                    viewport: { once: true },
                    transition: { duration: 0, delay: 0 },
                };
            }
            return {
                initial: { opacity: 0, scale: 0.8 },
                whileInView: { opacity: 1, scale: 1 },
                viewport: { once: true },
                transition: { duration: 0.6 * scale, delay: delay * scale },
            };
        };

        const lineEntrance = (delay = 0.4) => {
            if (disableAnimations) {
                return {
                    initial: { opacity: 1, scaleX: 1 },
                    whileInView: { opacity: 1, scaleX: 1 },
                    viewport: { once: true },
                    transition: { duration: 0, delay: 0 },
                };
            }
            return {
                initial: { opacity: 0, scaleX: 0 },
                whileInView: { opacity: 1, scaleX: 1 },
                viewport: { once: true },
                transition: { duration: 0.7 * scale, delay: delay * scale },
            };
        };

        const fadeEntrance = (delay = 0.55) => {
            if (disableAnimations) {
                return {
                    initial: { opacity: 1 },
                    whileInView: { opacity: 1 },
                    viewport: { once: true },
                    transition: { duration: 0, delay: 0 },
                };
            }
            return {
                initial: { opacity: 0 },
                whileInView: { opacity: 1 },
                viewport: { once: true },
                transition: { duration: 0.5 * scale, delay: delay * scale },
            };
        };

        return {
            disableAnimations,
            durationScale: scale,
            showGlowLayers: enableGlowEffects,
            gpuStyle: useGPUAcceleration ? GPU_STYLE : NO_GPU_STYLE,
            entrance,
            scaleEntrance,
            lineEntrance,
            fadeEntrance,
        };
    }, [perf]);
}
