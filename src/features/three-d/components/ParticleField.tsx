'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
// Optimized Three.js imports - tree-shakable specific imports only
import {
    Color,
    IcosahedronGeometry,
    InstancedBufferAttribute,
    InstancedMesh,
    Matrix4,
    NormalBlending,
    Object3D,
    ShaderMaterial,
} from 'three/src/Three.js';
import { usePerformanceMode } from '@/hooks/useReducedMotion';
import { performanceOptimizer } from '@/utils/performanceOptimizer';
import { useThreeQuality } from '../AdaptiveQualityContext';

const vertexShader = /* glsl */ `
    uniform float uTime;
    uniform float uAmplitude;

    attribute float aSeed;

    varying float vWave;

    void main() {
        vec3 transformed = position;
        float wave = sin(uTime * 0.65 + aSeed * 6.2831 + instanceMatrix[3].x * 0.2 + instanceMatrix[3].z * 0.25);
        transformed += normal * wave * uAmplitude;
        vWave = wave;

        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(transformed, 1.0);
        gl_Position = projectionMatrix * mvPosition;
    }
`;

const fragmentShader = /* glsl */ `
    uniform vec3 uBaseColor;
    uniform vec3 uShiftColor;
    uniform float uOpacity;

    varying float vWave;

    void main() {
        float waveMix = smoothstep(-1.0, 1.0, vWave);
        vec3 color = mix(uBaseColor, uShiftColor, waveMix * 0.55);
        gl_FragColor = vec4(color, uOpacity);
    }
`;

interface ParticleFieldProps {
    count?: number;
    color?: string;
}

export function ParticleField({ count = 1000, color = '#4f46e5' }: ParticleFieldProps) {
    const meshRef = useRef<InstancedMesh | null>(null);
    const materialRef = useRef<ShaderMaterial | null>(null);
    const { isMobile, isLowPower, shouldReduceAnimations } = usePerformanceMode();
    const { instanceCount, tier, shouldAnimate } = useThreeQuality();

    const optimizedCount = useMemo(() => {
        const tierScale = tier === 'high' ? 1 : tier === 'mid' ? 0.75 : 0.45;
        const deviceCount = performanceOptimizer.getOptimizedParticleCount(count);
        return Math.max(24, Math.floor(Math.min(deviceCount, instanceCount) * tierScale));
    }, [count, instanceCount, tier]);

    const { geometry, matrices } = useMemo(() => {
        const baseGeometry = new IcosahedronGeometry(isMobile ? 0.05 : 0.04, 0);
        const seedArray = new Float32Array(optimizedCount);
        const matrixArray = new Float32Array(optimizedCount * 16);

        const dummy = new Object3D();
        for (let i = 0; i < optimizedCount; i += 1) {
            const radius = 6 + Math.random() * 10;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI;

            const x = radius * Math.sin(phi) * Math.cos(theta);
            const y = (Math.random() - 0.5) * 10;
            const z = radius * Math.sin(phi) * Math.sin(theta);

            dummy.position.set(x, y, z);
            dummy.rotation.set(
                Math.random() * Math.PI,
                Math.random() * Math.PI,
                Math.random() * Math.PI
            );
            const scale = isMobile ? 0.85 + Math.random() * 0.45 : 1 + Math.random() * 0.65;
            dummy.scale.setScalar(scale);
            dummy.updateMatrix();

            dummy.matrix.toArray(matrixArray, i * 16);
            seedArray[i] = Math.random();
        }

        baseGeometry.setAttribute('aSeed', new InstancedBufferAttribute(seedArray, 1));

        return {
            geometry: baseGeometry,
            matrices: matrixArray,
        };
    }, [optimizedCount, isMobile]);

    const uniforms = useMemo(() => {
        const baseColor = new Color(color);
        const shiftColor = baseColor.clone().offsetHSL(0.08, 0.05, 0.08);
        return {
            uTime: { value: 0 },
            uAmplitude: { value: isLowPower ? 0.045 : 0.08 },
            uOpacity: { value: isLowPower ? 0.24 : 0.34 },
            uBaseColor: { value: baseColor },
            uShiftColor: { value: shiftColor },
        };
    }, [color, isLowPower]);

    useEffect(() => {
        if (!meshRef.current) return;

        const matrix = new Matrix4();
        for (let i = 0; i < optimizedCount; i += 1) {
            matrix.fromArray(matrices, i * 16);
            meshRef.current.setMatrixAt(i, matrix);
        }
        meshRef.current.instanceMatrix.needsUpdate = true;
    }, [optimizedCount, matrices]);

    useFrame((state) => {
        if (!meshRef.current || !materialRef.current) return;
        if (!shouldAnimate) return;

        const elapsed = state.clock.elapsedTime;
        if (!performanceOptimizer.throttleFrameUpdates(elapsed, shouldReduceAnimations ? 3 : 2)) {
            return;
        }

        materialRef.current.uniforms.uTime.value = elapsed;
        const speed = isLowPower ? 0.03 : 0.05;
        meshRef.current.rotation.y = elapsed * speed;
        meshRef.current.rotation.x = elapsed * speed * 0.55;
    });

    useEffect(() => {
        return () => {
            geometry.dispose();
            materialRef.current?.dispose();
        };
    }, [geometry]);

    return (
        <instancedMesh ref={meshRef} args={[geometry, undefined, optimizedCount]} frustumCulled>
            <shaderMaterial
                ref={materialRef}
                vertexShader={vertexShader}
                fragmentShader={fragmentShader}
                uniforms={uniforms}
                transparent
                depthWrite={false}
                blending={NormalBlending}
            />
        </instancedMesh>
    );
}
