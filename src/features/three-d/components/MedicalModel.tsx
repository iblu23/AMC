'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
// Optimized Three.js imports - tree-shakable specific imports only
import {
    BoxGeometry,
    Color,
    Group,
    IcosahedronGeometry,
    LOD,
    Mesh,
    MeshStandardMaterial,
    SphereGeometry,
    TorusGeometry,
    Vector3,
} from 'three/src/Three.js';
import { usePerformanceMode } from '@/hooks/useReducedMotion';
import { performanceOptimizer } from '@/utils/performanceOptimizer';
import { useThreeQuality } from '../AdaptiveQualityContext';

const UNIT_SCALE = new Vector3(1, 1, 1);

type MedicalModelType = 'sphere' | 'box' | 'torus';

interface MedicalModelProps {
    type?: MedicalModelType;
    color?: string;
    autoRotate?: boolean;
}

function createMaterial(color: string, emissiveBoost = 0.18) {
    const base = new Color(color);
    return new MeshStandardMaterial({
        color: base,
        roughness: 0.2,
        metalness: 0.78,
        emissive: base.clone().multiplyScalar(emissiveBoost),
        emissiveIntensity: 0.42,
    });
}

function buildLOD(
    type: MedicalModelType,
    color: string,
    baseSegments: number,
    lodDistances: [number, number, number]
) {
    const lod = new LOD();

    let highGeometry;
    let midGeometry;
    let lowGeometry;

    if (type === 'box') {
        highGeometry = new BoxGeometry(2, 2, 2, 10, 10, 10);
        midGeometry = new BoxGeometry(2, 2, 2, 4, 4, 4);
        lowGeometry = new BoxGeometry(2, 2, 2, 1, 1, 1);
    } else if (type === 'torus') {
        highGeometry = new TorusGeometry(
            1.5,
            0.5,
            Math.max(16, Math.floor(baseSegments * 0.5)),
            Math.max(48, Math.floor(baseSegments * 2))
        );
        midGeometry = new TorusGeometry(1.5, 0.5, 10, 22);
        lowGeometry = new TorusGeometry(1.5, 0.5, 6, 12);
    } else {
        highGeometry = new SphereGeometry(1.5, baseSegments, baseSegments);
        midGeometry = new SphereGeometry(
            1.5,
            Math.max(18, Math.floor(baseSegments * 0.55)),
            Math.max(18, Math.floor(baseSegments * 0.55))
        );
        lowGeometry = new IcosahedronGeometry(1.5, 1);
    }

    const highMesh = new Mesh(highGeometry, createMaterial(color, 0.22));
    const midMesh = new Mesh(midGeometry, createMaterial(color, 0.16));
    const lowMesh = new Mesh(lowGeometry, createMaterial(color, 0.12));

    highMesh.castShadow = true;
    highMesh.receiveShadow = true;
    midMesh.castShadow = false;
    midMesh.receiveShadow = true;
    lowMesh.castShadow = false;
    lowMesh.receiveShadow = false;

    lod.addLevel(highMesh, lodDistances[0], 0.12);
    lod.addLevel(midMesh, lodDistances[1], 0.18);
    lod.addLevel(lowMesh, lodDistances[2], 0.22);

    return lod;
}

export function MedicalModel({
    type = 'sphere',
    color = '#4f46e5',
    autoRotate = true,
}: MedicalModelProps) {
    const groupRef = useRef<Group | null>(null);
    const lodRef = useRef<LOD | null>(null);
    const [hovered, setHovered] = useState(false);
    const { isMobile, shouldReduceAnimations } = usePerformanceMode();
    const { lodDistances, tier, shouldAnimate, wakeRenderLoop } = useThreeQuality();

    const segments = useMemo(() => {
        const base = tier === 'high' ? 72 : tier === 'mid' ? 54 : 38;
        return performanceOptimizer.getOptimizedGeometry(base);
    }, [tier]);

    const lodObject = useMemo(
        () => buildLOD(type, color, segments, lodDistances),
        [type, color, segments, lodDistances]
    );

    useEffect(() => {
        lodRef.current = lodObject;
        return () => {
            lodObject.levels.forEach((level) => {
                const mesh = level.object as Mesh;
                mesh.geometry.dispose();
                const material = mesh.material;
                if (Array.isArray(material)) {
                    material.forEach((item) => item.dispose());
                } else {
                    material.dispose();
                }
            });
        };
    }, [lodObject]);

    useFrame((state, delta) => {
        if (!groupRef.current || !lodRef.current) return;
        if (!shouldAnimate && !hovered) return;

        const elapsed = state.clock.elapsedTime;
        if (shouldReduceAnimations && !performanceOptimizer.throttleFrameUpdates(elapsed, 2)) {
            return;
        }

        if (autoRotate) {
            const speed = isMobile ? 0.24 : tier === 'high' ? 0.48 : 0.34;
            groupRef.current.rotation.y += delta * speed;
            groupRef.current.rotation.x += delta * speed * 0.35;
        }

        if (!shouldReduceAnimations) {
            groupRef.current.position.y = Math.sin(elapsed * (isMobile ? 1 : 1.8)) * (isMobile ? 0.08 : 0.18);
        }

        if (hovered && !shouldReduceAnimations) {
            const scale = 1 + Math.sin(elapsed * 2) * 0.08;
            groupRef.current.scale.setScalar(scale);
        } else {
            groupRef.current.scale.lerp(UNIT_SCALE, 0.08);
        }

        lodRef.current.update(state.camera);
    });

    return (
        <group
            ref={groupRef}
            onPointerOver={() => {
                if (!isMobile) {
                    setHovered(true);
                    wakeRenderLoop(1200);
                }
            }}
            onPointerOut={() => {
                setHovered(false);
                wakeRenderLoop(600);
            }}
        >
            <primitive object={lodObject} />
        </group>
    );
}
