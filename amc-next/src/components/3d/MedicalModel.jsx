'use client';

import { useRef, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Box, Sphere, Torus, MeshDistortMaterial, Float } from '@react-three/drei';
import { usePerformanceMode } from '../../hooks/useReducedMotion';
import { performanceOptimizer } from '../../utils/performanceOptimizer';

export function MedicalModel({ type = 'sphere', color = '#4f46e5', autoRotate = true }) {
    const meshRef = useRef();
    const [hovered, setHovered] = useState(false);
    const { isMobile, shouldReduceAnimations } = usePerformanceMode();

    // Optimize geometry segments based on device
    const segments = useMemo(() => {
        const base = 64;
        return performanceOptimizer.getOptimizedGeometry(base);
    }, []);

    useFrame((state, delta) => {
        if (!meshRef.current) return;

        const time = state.clock.elapsedTime;

        // Throttle updates on lower-end devices
        if (shouldReduceAnimations && !performanceOptimizer.throttleFrameUpdates(time, 2)) return;

        if (autoRotate) {
            const speed = isMobile ? 0.3 : 0.5;
            meshRef.current.rotation.y += delta * speed;
            meshRef.current.rotation.x += delta * (speed * 0.4);
        }

        if (hovered && !shouldReduceAnimations) {
            const scale = 1 + Math.sin(time * 2) * 0.1;
            meshRef.current.scale.x = scale;
            meshRef.current.scale.y = scale;
            meshRef.current.scale.z = scale;
        }
    });

    const renderModel = () => {
        switch (type) {
            case 'box':
                return (
                    <Box
                        ref={meshRef}
                        args={[2, 2, 2]}
                        onPointerOver={() => !isMobile && setHovered(true)}
                        onPointerOut={() => setHovered(false)}
                    >
                        <MeshDistortMaterial
                            color={color}
                            attach="material"
                            distort={isMobile ? 0.15 : 0.3}
                            speed={isMobile ? 1 : 2}
                            roughness={0.2}
                            metalness={0.8}
                        />
                    </Box>
                );
            case 'torus':
                return (
                    <Torus
                        ref={meshRef}
                        args={[
                            1.5,
                            0.5,
                            Math.max(8, Math.floor(segments * 0.25)),
                            Math.max(32, Math.floor(segments * 1.5)),
                        ]}
                        onPointerOver={() => !isMobile && setHovered(true)}
                        onPointerOut={() => setHovered(false)}
                    >
                        <MeshDistortMaterial
                            color={color}
                            attach="material"
                            distort={isMobile ? 0.2 : 0.4}
                            speed={isMobile ? 0.8 : 1.5}
                            roughness={0.1}
                            metalness={0.9}
                        />
                    </Torus>
                );
            default:
                return (
                    <Sphere
                        ref={meshRef}
                        args={[1.5, segments, segments]}
                        onPointerOver={() => !isMobile && setHovered(true)}
                        onPointerOut={() => setHovered(false)}
                    >
                        <MeshDistortMaterial
                            color={color}
                            attach="material"
                            distort={isMobile ? 0.25 : 0.5}
                            speed={isMobile ? 1 : 2}
                            roughness={0.2}
                            metalness={0.8}
                        />
                    </Sphere>
                );
        }
    };

    return (
        <Float
            speed={isMobile ? 1 : 2}
            rotationIntensity={isMobile ? 0.2 : 0.5}
            floatIntensity={isMobile ? 0.2 : 0.5}
            enabled={!shouldReduceAnimations}
        >
            {renderModel()}
        </Float>
    );
}
