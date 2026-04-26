'use client';

import { Canvas, useThree } from '@react-three/fiber';
import { Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePerformanceMode } from '@/hooks/useReducedMotion';
import { useHardwareCapabilities, type HardwareTier } from '@/hooks/useHardwareCapabilities';
import { useAdaptive3DQuality } from '../adaptiveQuality';
import { ThreeQualityProvider } from '../AdaptiveQualityContext';
import { PremiumBackgroundFallback } from './PremiumBackgroundFallback';

const WAKE_WINDOW_MS = 1200;

function mapTierTo3D(tier: HardwareTier): 'high' | 'mid' | 'low' {
    if (tier === 'high') return 'high';
    if (tier === 'mid') return 'mid';
    return 'low';
}

interface DemandLoopControllerProps {
    wakeUntilRef: React.MutableRefObject<number>;
    wakeTick: number;
}

function DemandLoopController({ wakeUntilRef, wakeTick }: DemandLoopControllerProps) {
    const invalidate = useThree((state) => state.invalidate);

    useEffect(() => {
        let rafId = 0;

        const tick = () => {
            const shouldRender = wakeUntilRef.current > performance.now();
            if (shouldRender) {
                invalidate();
                rafId = requestAnimationFrame(tick);
            }
        };

        if (wakeUntilRef.current > performance.now()) {
            invalidate();
            rafId = requestAnimationFrame(tick);
        }

        return () => {
            if (rafId) cancelAnimationFrame(rafId);
        };
    }, [invalidate, wakeUntilRef, wakeTick]);

    return null;
}

interface Scene3DProps {
    children?: ReactNode;
    cameraPosition?: [number, number, number];
    enableControls?: boolean;
    wakeWindowMs?: number;
}

export function Scene3D({
    children,
    cameraPosition = [0, 0, 5],
    enableControls = false,
    wakeWindowMs = WAKE_WINDOW_MS,
}: Scene3DProps) {
    const { shouldDisable3D, isMobile } = usePerformanceMode();
    const hw = useHardwareCapabilities();
    const maxTier = mapTierTo3D(hw.tier);
    const { webglSupported, effectiveTier, profile } = useAdaptive3DQuality(maxTier);
    const wakeUntilRef = useRef(0);
    const [wakeTick, setWakeTick] = useState(0);

    const wakeRenderLoop = useCallback(
        (durationMs: number = wakeWindowMs) => {
            const nextWakeDeadline = performance.now() + Math.max(200, durationMs);
            wakeUntilRef.current = Math.max(wakeUntilRef.current, nextWakeDeadline);
            setWakeTick((prev) => prev + 1);
        },
        [wakeWindowMs]
    );

    useEffect(() => {
        if (!webglSupported || shouldDisable3D || isMobile || !enableControls) {
            return;
        }

        const handlePointerDown = () => wakeRenderLoop();
        const handleWheel = () => wakeRenderLoop();

        window.addEventListener('pointerdown', handlePointerDown);
        window.addEventListener('wheel', handleWheel, { passive: true });

        return () => {
            window.removeEventListener('pointerdown', handlePointerDown);
            window.removeEventListener('wheel', handleWheel);
        };
    }, [webglSupported, shouldDisable3D, isMobile, enableControls, wakeRenderLoop]);

    if (!webglSupported || shouldDisable3D) {
        return <PremiumBackgroundFallback fixed={false} />;
    }

    const dpr = effectiveTier === 'low' ? 1 : Math.min(profile.dpr[1], window.devicePixelRatio);

    return (
        <Suspense fallback={<PremiumBackgroundFallback fixed={false} />}>
            <ThreeQualityProvider
                value={{
                    tier: effectiveTier,
                    lodDistances: [profile.lodNear, profile.lodMid, profile.lodFar],
                    instanceCount: profile.instanceCount,
                    shouldAnimate: true,
                    wakeRenderLoop,
                }}
            >
                <Canvas
                    frameloop="demand"
                    gl={{
                        antialias: profile.antialias,
                        powerPreference: effectiveTier === 'low' ? 'low-power' : 'high-performance',
                        alpha: true,
                    }}
                    camera={{ position: cameraPosition, fov: 50 }}
                    dpr={dpr}
                    style={{ position: 'absolute', inset: 0 }}
                >
                    <ambientLight intensity={0.65} />
                    <directionalLight position={[4, 5, 6]} intensity={1.35} />
                    <pointLight position={[-5, -3, 4]} intensity={0.35} />
                    <DemandLoopController wakeUntilRef={wakeUntilRef} wakeTick={wakeTick} />
                    {children}
                </Canvas>
            </ThreeQualityProvider>
        </Suspense>
    );
}
