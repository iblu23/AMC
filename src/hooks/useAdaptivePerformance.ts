'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useHardwareCapabilities, type HardwareTier } from './useHardwareCapabilities';
import { useReducedMotion, useLowPowerMode } from './useReducedMotion';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export type VisualQuality = 'ultra' | 'high' | 'medium' | 'low';

export interface AdaptivePerformanceState {
    /** Current visual quality level — adjusted in real time */
    quality: VisualQuality;
    /** Hardware tier from static detection */
    tier: HardwareTier;
    /** Real-time smoothed FPS (0 when not yet measured) */
    fps: number;
    /** Whether animations should be completely disabled */
    disableAnimations: boolean;
    /** Whether to use GPU-accelerated transforms (will-change, translateZ) */
    useGPUAcceleration: boolean;
    /** Whether to enable backdrop-blur effects */
    enableBackdropBlur: boolean;
    /** Whether to enable glow / ambient light effects */
    enableGlowEffects: boolean;
    /** Maximum simultaneous animated elements */
    maxAnimatedElements: number;
    /** Blur intensity class (Tailwind) */
    blurClass: string;
    /** Animation duration multiplier (1 = normal, >1 = slower/simpler) */
    durationScale: number;
    /** Whether to enable staggered entrance animations */
    enableStagger: boolean;
    /** Whether hover micro-interactions are enabled */
    enableHoverEffects: boolean;
}

/* ------------------------------------------------------------------ */
/*  FPS Monitor                                                        */
/* ------------------------------------------------------------------ */

function useFPSMonitor(enabled: boolean): number {
    const [fps, setFps] = useState(0);
    const framesRef = useRef<number[]>([]);
    const rafRef = useRef<number>(0);
    const lastTimeRef = useRef(0);
    const frameCountRef = useRef(0);

    useEffect(() => {
        if (!enabled || typeof requestAnimationFrame === 'undefined') return;

        const measure = (now: number) => {
            if (lastTimeRef.current > 0) {
                const delta = now - lastTimeRef.current;
                framesRef.current.push(delta);

                // Keep a rolling window of 20 frames (~0.33s at 60fps) - reduced from 30
                if (framesRef.current.length > 20) {
                    framesRef.current.shift();
                }

                // Update state every 20 frames to reduce overhead
                frameCountRef.current += 1;
                if (frameCountRef.current >= 20 && framesRef.current.length >= 10) {
                    const avg =
                        framesRef.current.reduce((a, b) => a + b, 0) / framesRef.current.length;
                    setFps(Math.round(1000 / avg));
                    frameCountRef.current = 0;
                }
            }
            lastTimeRef.current = now;
            rafRef.current = requestAnimationFrame(measure);
        };

        rafRef.current = requestAnimationFrame(measure);

        return () => {
            cancelAnimationFrame(rafRef.current);
        };
    }, [enabled]);

    return fps;
}

/* ------------------------------------------------------------------ */
/*  Quality Resolver                                                   */
/* ------------------------------------------------------------------ */

function resolveQuality(
    tier: HardwareTier,
    fps: number,
    reducedMotion: boolean,
    lowPower: boolean
): VisualQuality {
    if (reducedMotion || lowPower) return 'low';

    // If FPS measurement is available and sustained low, downgrade
    if (fps > 0 && fps < 30) return 'low';
    if (fps > 0 && fps < 45) return 'medium';

    // Static tier-based default while FPS warms up
    if (tier === 'high') return 'high';
    if (tier === 'mid') return 'medium';
    return 'low';
}

/* ------------------------------------------------------------------ */
/*  Hook                                                               */
/* ------------------------------------------------------------------ */

export function useAdaptivePerformance(): AdaptivePerformanceState {
    const hw = useHardwareCapabilities();
    const reducedMotion = useReducedMotion();
    const lowPower = useLowPowerMode();

    // Only monitor FPS on high tier (avoid wasting cycles on mid/low tiers)
    const shouldMonitorFPS = hw.tier === 'high' && !reducedMotion;
    const fps = useFPSMonitor(shouldMonitorFPS);

    const quality = useMemo(
        () => resolveQuality(hw.tier, fps, reducedMotion, lowPower),
        [hw.tier, fps, reducedMotion, lowPower]
    );

    return useMemo<AdaptivePerformanceState>(() => {
        const disableAnimations = reducedMotion || quality === 'low';

        switch (quality) {
            case 'ultra':
                return {
                    quality,
                    tier: hw.tier,
                    fps,
                    disableAnimations: false,
                    useGPUAcceleration: true,
                    enableBackdropBlur: true,
                    enableGlowEffects: true,
                    maxAnimatedElements: 50,
                    blurClass: 'backdrop-blur-2xl',
                    durationScale: 1,
                    enableStagger: true,
                    enableHoverEffects: true,
                };
            case 'high':
                return {
                    quality,
                    tier: hw.tier,
                    fps,
                    disableAnimations: false,
                    useGPUAcceleration: true,
                    enableBackdropBlur: true,
                    enableGlowEffects: true,
                    maxAnimatedElements: 25,
                    blurClass: 'backdrop-blur-xl',
                    durationScale: 0.9,
                    enableStagger: true,
                    enableHoverEffects: true,
                };
            case 'medium':
                return {
                    quality,
                    tier: hw.tier,
                    fps,
                    disableAnimations: false,
                    useGPUAcceleration: true,
                    enableBackdropBlur: true,
                    enableGlowEffects: false,
                    maxAnimatedElements: 10,
                    blurClass: 'backdrop-blur-md',
                    durationScale: 1,
                    enableStagger: true,
                    enableHoverEffects: false,
                };
            case 'low':
            default:
                return {
                    quality,
                    tier: hw.tier,
                    fps,
                    disableAnimations,
                    useGPUAcceleration: false,
                    enableBackdropBlur: false,
                    enableGlowEffects: false,
                    maxAnimatedElements: 0,
                    blurClass: '',
                    durationScale: 0,
                    enableStagger: false,
                    enableHoverEffects: false,
                };
        }
    }, [quality, hw.tier, fps, reducedMotion]);
}

/* ------------------------------------------------------------------ */
/*  Animation config helper for Framer Motion                          */
/* ------------------------------------------------------------------ */

export interface AdaptiveAnimationConfig {
    initial: Record<string, number>;
    animate: Record<string, number>;
    transition: {
        duration: number;
        delay: number;
        ease: number[];
    };
}

export function getAdaptiveEntrance(
    perf: AdaptivePerformanceState,
    index: number,
    staggerBase = 0.04
): AdaptiveAnimationConfig {
    if (perf.disableAnimations) {
        return {
            initial: { opacity: 1, y: 0 },
            animate: { opacity: 1, y: 0 },
            transition: { duration: 0, delay: 0, ease: [0, 0, 1, 1] },
        };
    }

    const clampedIndex = Math.min(index, perf.maxAnimatedElements);
    const delay = perf.enableStagger ? clampedIndex * staggerBase : 0;

    return {
        initial: { opacity: 0, y: perf.quality === 'ultra' ? 32 : 20 },
        animate: { opacity: 1, y: 0 },
        transition: {
            duration: 0.55 * perf.durationScale,
            delay,
            ease: [0.22, 1, 0.36, 1],
        },
    };
}
