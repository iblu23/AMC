'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei';

export type RenderTier = 'high' | 'mid' | 'low';

interface TierProfile {
    dpr: [number, number];
    antialias: boolean;
    shadows: boolean;
    shadowMapSize: number;
    lodNear: number;
    lodMid: number;
    lodFar: number;
    instanceCount: number;
}

const TIER_PROFILES: Record<RenderTier, TierProfile> = {
    high: {
        dpr: [1.2, 2],
        antialias: true,
        shadows: true,
        shadowMapSize: 2048,
        lodNear: 0,
        lodMid: 7,
        lodFar: 16,
        instanceCount: 220,
    },
    mid: {
        dpr: [1, 1.5],
        antialias: false,
        shadows: true,
        shadowMapSize: 1024,
        lodNear: 0,
        lodMid: 5,
        lodFar: 11,
        instanceCount: 128,
    },
    low: {
        dpr: [0.75, 1],
        antialias: false,
        shadows: false,
        shadowMapSize: 512,
        lodNear: 0,
        lodMid: 3,
        lodFar: 7,
        instanceCount: 72,
    },
};

const stepDownTier = (tier: RenderTier): RenderTier => {
    if (tier === 'high') return 'mid';
    return 'low';
};

const tierRank: Record<RenderTier, number> = {
    high: 3,
    mid: 2,
    low: 1,
};

const clampTier = (tier: RenderTier, maxTier?: RenderTier): RenderTier => {
    if (!maxTier) return tier;
    return tierRank[tier] > tierRank[maxTier] ? maxTier : tier;
};

const scoreTier = (score: number): RenderTier => {
    if (score >= 8) return 'high';
    if (score >= 5) return 'mid';
    return 'low';
};

const detectTierFromRenderer = async (): Promise<{ supported: boolean; tier: RenderTier }> => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return { supported: false, tier: 'low' };
    }

    const { WebGLRenderer } = await import('three');
    let renderer: InstanceType<typeof WebGLRenderer> | null = null;
    const canvas = document.createElement('canvas');

    try {
        renderer = new WebGLRenderer({
            canvas,
            antialias: false,
            alpha: true,
            powerPreference: 'high-performance',
        });

        const caps = renderer.capabilities;
        const cores = Math.max(1, navigator.hardwareConcurrency || 2);

        let score = 0;
        score += caps.isWebGL2 ? 2 : 0;
        score += cores >= 8 ? 3 : cores >= 4 ? 2 : 1;
        score += caps.maxTextures >= 16 ? 1 : 0;
        score += caps.maxTextureSize >= 8192 ? 2 : caps.maxTextureSize >= 4096 ? 1 : 0;
        score += caps.maxSamples >= 4 ? 1 : 0;
        score += caps.getMaxPrecision('highp') === 'highp' ? 1 : 0;

        return { supported: true, tier: scoreTier(score) };
    } catch {
        return { supported: false, tier: 'low' };
    } finally {
        renderer?.dispose();
        canvas.remove();
    }
};

export interface AdaptiveQualityState {
    webglSupported: boolean;
    baseTier: RenderTier;
    effectiveTier: RenderTier;
    profile: TierProfile;
    degradeQuality: () => void;
    restoreQuality: () => void;
}

export function useAdaptive3DQuality(maxTier?: RenderTier): AdaptiveQualityState {
    const [webglSupported, setWebglSupported] = useState(true);
    const [baseTier, setBaseTier] = useState<RenderTier>('mid');
    const [effectiveTier, setEffectiveTier] = useState<RenderTier>('mid');

    useEffect(() => {
        void detectTierFromRenderer().then((result) => {
            setWebglSupported(result.supported);
            setBaseTier(result.tier);
            setEffectiveTier(result.tier);
        });
    }, []);

    const degradeQuality = useCallback(() => {
        setEffectiveTier((current) => stepDownTier(current));
    }, []);

    const restoreQuality = useCallback(() => {
        setEffectiveTier(baseTier);
    }, [baseTier]);

    const clampedTier = useMemo(
        () => clampTier(effectiveTier, maxTier),
        [effectiveTier, maxTier]
    );
    const profile = useMemo(() => TIER_PROFILES[clampedTier], [clampedTier]);

    return {
        webglSupported,
        baseTier,
        effectiveTier: clampedTier,
        profile,
        degradeQuality,
        restoreQuality,
    };
}

interface AdaptiveScenePerformanceProps {
    minFps?: number;
    dprRange: [number, number];
    onSustainedDecline: () => void;
}

export function AdaptiveScenePerformance({
    minFps = 45,
    dprRange,
    onSustainedDecline,
}: AdaptiveScenePerformanceProps) {
    const declineStreakRef = useRef(0);

    return (
        <>
            <AdaptiveDpr pixelated key={`${dprRange[0]}-${dprRange[1]}`} />
            <PerformanceMonitor
                flipflops={6}
                onDecline={(api) => {
                    if (api.fps < minFps) {
                        declineStreakRef.current += 1;
                        if (declineStreakRef.current >= 3) {
                            declineStreakRef.current = 0;
                            onSustainedDecline();
                        }
                        return;
                    }
                    declineStreakRef.current = 0;
                }}
                onIncline={() => {
                    declineStreakRef.current = 0;
                }}
            />
        </>
    );
}
