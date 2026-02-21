'use client';

import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import { Suspense, useMemo } from 'react';
import { usePerformanceMode } from '../../hooks/useReducedMotion';
import { performanceOptimizer } from '../../utils/performanceOptimizer';

function Loader() {
    return (
        <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
    );
}

export function Scene3D({ children, cameraPosition = [0, 0, 5], enableControls = true }) {
    const { shouldDisable3D, isMobile } = usePerformanceMode();

    const canvasConfig = useMemo(() => {
        const config = performanceOptimizer.getCanvasConfig();
        return {
            dpr: config.dpr,
            gl: {
                antialias: config.antialias,
                powerPreference: config.powerPreference,
                alpha: config.alpha,
                stencil: config.stencil,
                depth: true, // Keep depth for 3D
                preserveDrawingBuffer: config.preserveDrawingBuffer,
            },
            shadows: !isMobile, // Disable shadows on mobile
            frameloop: shouldDisable3D ? 'demand' : 'always',
        };
    }, [shouldDisable3D, isMobile]);

    if (shouldDisable3D) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/5 to-accent/5" />
        );
    }

    return (
        <div className="w-full h-full">
            <Canvas {...canvasConfig}>
                <Suspense fallback={null}>
                    <PerspectiveCamera makeDefault position={cameraPosition} />

                    <ambientLight intensity={0.5} />
                    <directionalLight
                        position={[10, 10, 5]}
                        intensity={1}
                        castShadow={!isMobile}
                        shadow-mapSize-width={isMobile ? 512 : 1024}
                        shadow-mapSize-height={isMobile ? 512 : 1024}
                    />
                    <spotLight
                        position={[-10, 10, -5]}
                        angle={0.3}
                        penumbra={1}
                        intensity={0.5}
                        castShadow={false}
                    />

                    {children}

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
