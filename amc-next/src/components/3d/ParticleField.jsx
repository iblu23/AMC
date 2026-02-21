'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePerformanceMode } from '../../hooks/useReducedMotion';
import { performanceOptimizer } from '../../utils/performanceOptimizer';

export function ParticleField({ count = 1000, color = '#4f46e5' }) {
    const pointsRef = useRef();
    const { isMobile, isLowPower, shouldReduceAnimations } = usePerformanceMode();

    // Optimize particle count based on device capabilities
    const optimizedCount = useMemo(() => {
        return performanceOptimizer.getOptimizedParticleCount(count);
    }, [count]);

    const particles = useMemo(() => {
        const positions = new Float32Array(optimizedCount * 3);
        const colors = new Float32Array(optimizedCount * 3);
        const colorObj = new THREE.Color(color);

        for (let i = 0; i < optimizedCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 20;
            positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 20;

            colors[i * 3] = colorObj.r;
            colors[i * 3 + 1] = colorObj.g;
            colors[i * 3 + 2] = colorObj.b;
        }

        return { positions, colors };
    }, [optimizedCount, color]);

    // Optimize rotation updates with performance-aware throttling
    useFrame((state) => {
        if (!pointsRef.current) return;

        const time = state.clock.elapsedTime;

        // Throttle updates based on device capabilities
        if (!performanceOptimizer.throttleFrameUpdates(time, shouldReduceAnimations ? 3 : 2))
            return;

        const speed = isLowPower ? 0.5 : 1;
        pointsRef.current.rotation.y = time * 0.05 * speed;
        pointsRef.current.rotation.x = time * 0.03 * speed;
    });

    return (
        <points ref={pointsRef} frustumCulled={true}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={particles.positions.length / 3}
                    array={particles.positions}
                    itemSize={3}
                />
                <bufferAttribute
                    attach="attributes-color"
                    count={particles.colors.length / 3}
                    array={particles.colors}
                    itemSize={3}
                />
            </bufferGeometry>
            <pointsMaterial
                size={isMobile ? 0.1 : 0.05}
                vertexColors
                transparent
                opacity={isLowPower ? 0.6 : 0.8}
                sizeAttenuation
                depthWrite={false}
            />
        </points>
    );
}
