import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePerformanceMode } from '../../hooks/useReducedMotion';
import { performanceOptimizer } from '../../utils/performanceOptimizer';
import { useAdaptive3DQuality, AdaptiveScenePerformance } from './adaptiveQuality';
import { ThreeQualityProvider } from './AdaptiveQualityContext';
import { PremiumBackgroundFallback } from './PremiumBackgroundFallback';
import { usePerformanceOrchestrator } from '@/lib/performance/usePerformanceOrchestrator';

const WAKE_WINDOW_MS = 1200;

function mapOrchestratorModeToTier(qualityMode) {
    if (qualityMode === 'premium') return 'high';
    if (qualityMode === 'efficient') return 'low';
    return 'mid';
}

function DemandLoopController({ wakeUntilRef, wakeTick }) {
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

export function Scene3D({
    children,
    cameraPosition = [0, 0, 5],
    enableControls = true,
    wakeWindowMs = WAKE_WINDOW_MS,
}) {
    const { shouldDisable3D, isMobile } = usePerformanceMode();
    const orchestrator = usePerformanceOrchestrator();
    const maxTier = mapOrchestratorModeToTier(orchestrator.qualityMode);
    const { webglSupported, effectiveTier, profile, degradeQuality } = useAdaptive3DQuality(maxTier);
    const wakeUntilRef = useRef(0);
    const [wakeTick, setWakeTick] = useState(0);
    const [isAnimating, setIsAnimating] = useState(false);

    const wakeRenderLoop = useCallback(
        (durationMs = wakeWindowMs) => {
            const nextWakeDeadline = performance.now() + Math.max(200, durationMs);
            wakeUntilRef.current = Math.max(wakeUntilRef.current, nextWakeDeadline);
            setWakeTick((prev) => prev + 1);
            setIsAnimating(true);
        },
        [wakeWindowMs]
    );

    useEffect(() => {
        wakeRenderLoop(wakeWindowMs);
    }, [wakeRenderLoop, wakeWindowMs, effectiveTier]);

    useEffect(() => {
        if (!isAnimating) return;
        const timeout = window.setTimeout(() => {
            if (wakeUntilRef.current <= performance.now()) {
                setIsAnimating(false);
            }
        }, wakeWindowMs + 48);
        return () => window.clearTimeout(timeout);
    }, [isAnimating, wakeTick, wakeWindowMs]);

    const canvasConfig = useMemo(() => {
        const config = performanceOptimizer.getCanvasConfig();
        return {
            dpr: profile.dpr,
            gl: {
                antialias: profile.antialias && config.antialias,
                powerPreference: config.powerPreference,
                alpha: config.alpha,
                stencil: config.stencil,
                depth: true, // Keep depth for 3D
                preserveDrawingBuffer: config.preserveDrawingBuffer,
            },
            shadows: profile.shadows && !isMobile,
            frameloop: 'demand',
        };
    }, [isMobile, profile]);

    if (shouldDisable3D || !webglSupported) {
        return (
            <div className="w-full h-full">
                <PremiumBackgroundFallback fixed={false} className="w-full h-full rounded-2xl" />
            </div>
        );
    }

    return (
        <div
            className="w-full h-full"
            onPointerDown={() => wakeRenderLoop()}
            onPointerMove={() => wakeRenderLoop(500)}
            onWheel={() => wakeRenderLoop(800)}
            onTouchStart={() => wakeRenderLoop()}
            onTouchMove={() => wakeRenderLoop(650)}
        >
            <Canvas {...canvasConfig}>
                <Suspense fallback={null}>
                    <DemandLoopController wakeUntilRef={wakeUntilRef} wakeTick={wakeTick} />
                    <AdaptiveScenePerformance
                        dprRange={profile.dpr}
                        onSustainedDecline={degradeQuality}
                    />
                    <PerspectiveCamera makeDefault position={cameraPosition} />

                    <ambientLight intensity={0.5} />
                    <directionalLight
                        position={[10, 10, 5]}
                        intensity={1}
                        castShadow={profile.shadows && !isMobile}
                        shadow-mapSize-width={profile.shadowMapSize}
                        shadow-mapSize-height={profile.shadowMapSize}
                    />
                    <spotLight
                        position={[-10, 10, -5]}
                        angle={0.3}
                        penumbra={1}
                        intensity={0.5}
                        castShadow={false}
                    />

                    <ThreeQualityProvider
                        value={{
                            tier: effectiveTier,
                            lodDistances: [profile.lodNear, profile.lodMid, profile.lodFar],
                            instanceCount: profile.instanceCount,
                            shouldAnimate: isAnimating,
                            wakeRenderLoop,
                        }}
                    >
                        {children}
                    </ThreeQualityProvider>

                    {enableControls && (
                        <OrbitControls
                            enablePan={!isMobile}
                            enableZoom={!isMobile}
                            enableRotate={true}
                            minDistance={2}
                            maxDistance={20}
                            enableDamping={!isMobile}
                            dampingFactor={0.05}
                            onChange={() => wakeRenderLoop(700)}
                        />
                    )}

                    {!isMobile && <Environment preset="city" />}
                </Suspense>
            </Canvas>
        </div>
    );
}
