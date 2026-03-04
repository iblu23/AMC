import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import { Suspense, useMemo } from 'react';
import { usePerformanceMode } from '../../hooks/useReducedMotion';
import { performanceOptimizer } from '../../utils/performanceOptimizer';
import { useAdaptive3DQuality, AdaptiveScenePerformance } from './adaptiveQuality';
import { ThreeQualityProvider } from './AdaptiveQualityContext';
import { PremiumBackgroundFallback } from './PremiumBackgroundFallback';

function Loader() {
    return (
        <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
    );
}

export function Scene3D({ children, cameraPosition = [0, 0, 5], enableControls = true }) {
    const { shouldDisable3D, isMobile } = usePerformanceMode();
    const { webglSupported, effectiveTier, profile, degradeQuality } = useAdaptive3DQuality();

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
            frameloop: shouldDisable3D ? 'demand' : 'always',
        };
    }, [shouldDisable3D, isMobile, profile]);

    if (shouldDisable3D || !webglSupported) {
        return (
            <div className="w-full h-full">
                <PremiumBackgroundFallback fixed={false} className="w-full h-full rounded-2xl" />
            </div>
        );
    }

    return (
        <div className="w-full h-full">
            <Canvas {...canvasConfig}>
                <Suspense fallback={null}>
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
                        />
                    )}

                    {!isMobile && <Environment preset="city" />}
                </Suspense>
            </Canvas>
        </div>
    );
}
