import { useState, useEffect, useMemo } from 'react';
import { detectWebGLCapabilities } from '@/utils/webgl';

/**
 * Hardware capability tiers for progressive enhancement.
 * Components can scale visual fidelity based on the detected tier.
 */
export type HardwareTier = 'high' | 'mid' | 'low';

export interface HardwareCapabilities {
    /** Logical CPU cores (navigator.hardwareConcurrency) */
    cores: number;
    /** Device pixel ratio */
    dpr: number;
    /** Estimated display refresh rate (Hz) */
    refreshRate: number;
    /** Whether the display runs at ≥90 Hz */
    isHighRefreshRate: boolean;
    /** WebGL 2.0 support */
    webGL2: boolean;
    /** WebGPU support */
    webGPU: boolean;
    /** Device memory in GB (Chrome only, falls back to 4) */
    deviceMemoryGB: number;
    /** Overall hardware tier */
    tier: HardwareTier;
    /** Whether to enable premium visual effects (3D, particles, shaders) */
    enablePremiumEffects: boolean;
    /** Whether to enable smooth spring animations vs simple tweens */
    enableSpringAnimations: boolean;
    /** Whether to enable parallax / scroll-driven animations */
    enableParallax: boolean;
}

/** Detect WebGPU support */
function detectWebGPU(): boolean {
    if (typeof navigator === 'undefined') return false;
    return 'gpu' in navigator;
}

let cachedRefreshRate: number | null = null;
let refreshRatePromise: Promise<number> | null = null;

/** Estimate display refresh rate via rAF timing */
function estimateRefreshRate(): Promise<number> {
    return new Promise((resolve) => {
        if (typeof requestAnimationFrame === 'undefined') {
            resolve(60);
            return;
        }

        const samples: number[] = [];
        let prev = 0;
        let id: number;

        function tick(now: number) {
            if (prev > 0) {
                samples.push(now - prev);
            }
            prev = now;

            if (samples.length < 10) {
                id = requestAnimationFrame(tick);
            } else {
                const avgMs = samples.reduce((a, b) => a + b, 0) / samples.length;
                const hz = Math.round(1000 / avgMs);
                // Snap to common refresh rates
                if (hz >= 110) resolve(120);
                else if (hz >= 85) resolve(90);
                else resolve(60);
            }
        }

        id = requestAnimationFrame(tick);

        // Timeout fallback
        setTimeout(() => {
            cancelAnimationFrame(id);
            if (samples.length === 0) resolve(60);
        }, 500);
    });
}

/** Classify hardware into a tier */
function classifyTier(
    cores: number,
    memory: number,
    dpr: number,
    hz: number,
    webGL2: boolean
): HardwareTier {
    // High: ≥6 cores, ≥6 GB RAM, WebGL2, high DPR or high refresh
    if (cores >= 6 && memory >= 6 && webGL2 && (dpr >= 2 || hz >= 90)) return 'high';
    // Mid: ≥4 cores, ≥4 GB RAM, WebGL2
    if (cores >= 4 && memory >= 4 && webGL2) return 'mid';
    return 'low';
}

/**
 * Detects hardware capabilities and returns a tier + feature flags.
 * Runs detection once on mount; values are stable across re-renders.
 */
export function useHardwareCapabilities(): HardwareCapabilities {
    const [refreshRate, setRefreshRate] = useState(cachedRefreshRate ?? 60);

    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 2 : 2;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const deviceMemoryGB =
        typeof navigator !== 'undefined'
            ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4
            : 4;
    const webGL2 = useMemo(() => detectWebGLCapabilities().webgl2, []);
    const webGPU = useMemo(() => detectWebGPU(), []);

    useEffect(() => {
        let cancelled = false;
        if (cachedRefreshRate !== null) {
            setRefreshRate(cachedRefreshRate);
            return () => {
                cancelled = true;
            };
        }

        if (!refreshRatePromise) {
            refreshRatePromise = estimateRefreshRate().then((hz) => {
                cachedRefreshRate = hz;
                return hz;
            });
        }

        refreshRatePromise.then((hz) => {
            if (!cancelled) setRefreshRate(hz);
        });
        return () => {
            cancelled = true;
        };
    }, []);

    return useMemo(() => {
        const isHighRefreshRate = refreshRate >= 90;
        const tier = classifyTier(cores, deviceMemoryGB, dpr, refreshRate, webGL2);

        return {
            cores,
            dpr,
            refreshRate,
            isHighRefreshRate,
            webGL2,
            webGPU,
            deviceMemoryGB,
            tier,
            enablePremiumEffects: tier === 'high',
            enableSpringAnimations: tier !== 'low',
            enableParallax: tier !== 'low' && isHighRefreshRate,
        };
    }, [cores, dpr, refreshRate, webGL2, webGPU, deviceMemoryGB]);
}

export default useHardwareCapabilities;
