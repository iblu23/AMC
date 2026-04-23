'use client';

import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import { Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePerformanceMode } from '../../hooks/useReducedMotion';
import { performanceOptimizer } from '../../utils/performanceOptimizer';
import { useAdaptive3DQuality } from './adaptiveQuality';
import { PremiumBackgroundFallback } from './PremiumBackgroundFallback';
import { ThreeQualityProvider } from './AdaptiveQualityContext';
import { useHardwareCapabilities, type HardwareTier } from '@/hooks/useHardwareCapabilities';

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
    enableControls = true,
    wakeWindowMs = WAKE_WINDOW_MS,
}: Scene3DProps) {
    const { shouldDisable3D, isMobile } = usePerformanceMode();
    const hw = useHardwareCapabilities();
    const maxTier = mapTierTo3D(hw.tier);
    const { webglSupported, effectiveTier, profile, degradeQuality } = useAdaptive3DQuality(maxTier);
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
        if (!webglSupported || shouldDisable3D || isMobile) {
            return;
        }

        const handlePointerDown = () => wakeRenderLoop();
        const handleWheel = (e: WheelEvent) => {
            e.preventDefault();
            wakeRenderLoop();
        };

        window.addEventListener('pointerdown', handlePointerDown);
        window.addEventListener('wheel', handleWheel, { passive: false });

        return () => {
            window.removeEventListener('pointerdown', handlePointerDown);
            window.removeEventListener('wheel', handleWheel);
        };
    }, [webglSupported, shouldDisable3D, isMobile, wakeRenderLoop]);

    if (!webglSupported || shouldDisable3D) {
        return <PremiumBackgroundFallback />;
    }

    return (
        <Suspense fallback={<PremiumBackgroundFallback />}>
            <ThreeQualityProvider value={{ tier: effectiveTier, lodDistances: [0, 5, 11], instanceCount: 128, shouldAnimate: true, wakeRenderLoop: () => {} }}>
                <Canvas
                    gl={{
                        antialias: effectiveTier !== 'low',
                        powerPreference: effectiveTier === 'low' ? 'low-power' : 'high-performance',
                        alpha: true,
                    }}
                    dpr={effectiveTier === 'low' ? 1 : Math.min(2, window.devicePixelRatio)}
                    style={{ position: 'absolute', inset: 0 }}
                >
                    <PerspectiveCamera makeDefault position={cameraPosition} />
                    {enableControls && (
                        <OrbitControls
                            enableZoom={false}
                            enablePan={false}
                            enableRotate={!isMobile}
                            autoRotate={false}
                            autoRotateSpeed={0.5}
                        />
                    )}
                    <Environment preset="city" />
                    <DemandLoopController wakeUntilRef={wakeUntilRef} wakeTick={wakeTick} />
                    {children}
                </Canvas>
            </ThreeQualityProvider>
        </Suspense>
    );
}