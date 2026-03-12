import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';
import { usePerformanceMode } from '../../hooks/useReducedMotion';
import { performanceOptimizer } from '../../utils/performanceOptimizer';
import { useThreeQuality } from './AdaptiveQualityContext';

function createMaterial(color, emissiveBoost = 0.18) {
    const base = new THREE.Color(color);
    return new THREE.MeshStandardMaterial({
        color: base,
        roughness: 0.2,
        metalness: 0.78,
        emissive: base.clone().multiplyScalar(emissiveBoost),
        emissiveIntensity: 0.42,
    });
}

function buildLOD(type, color, baseSegments, lodDistances) {
    const lod = new THREE.LOD();

    let highGeometry;
    let midGeometry;
    let lowGeometry;

    if (type === 'box') {
        highGeometry = new THREE.BoxGeometry(2, 2, 2, 12, 12, 12);
        midGeometry = new THREE.BoxGeometry(2, 2, 2, 6, 6, 6);
        lowGeometry = new THREE.BoxGeometry(2, 2, 2, 2, 2, 2);
    } else if (type === 'torus') {
        highGeometry = new THREE.TorusGeometry(
            1.5,
            0.5,
            Math.max(16, Math.floor(baseSegments * 0.5)),
            Math.max(48, Math.floor(baseSegments * 2))
        );
        midGeometry = new THREE.TorusGeometry(1.5, 0.5, 12, 28);
        lowGeometry = new THREE.TorusGeometry(1.5, 0.5, 8, 16);
    } else {
        highGeometry = new THREE.SphereGeometry(1.5, baseSegments, baseSegments);
        midGeometry = new THREE.SphereGeometry(
            1.5,
            Math.max(20, Math.floor(baseSegments * 0.65)),
            Math.max(20, Math.floor(baseSegments * 0.65))
        );
        lowGeometry = new THREE.IcosahedronGeometry(1.5, 2);
    }

    const highMesh = new THREE.Mesh(highGeometry, createMaterial(color, 0.22));
    const midMesh = new THREE.Mesh(midGeometry, createMaterial(color, 0.16));
    const lowMesh = new THREE.Mesh(lowGeometry, createMaterial(color, 0.12));

    lod.addLevel(highMesh, lodDistances[0]);
    lod.addLevel(midMesh, lodDistances[1]);
    lod.addLevel(lowMesh, lodDistances[2]);

    return lod;
}

export function MedicalModel({ type = 'sphere', color = '#4f46e5', autoRotate = true }) {
    const groupRef = useRef();
    const lodRef = useRef();
    const [hovered, setHovered] = useState(false);
    const { isMobile, shouldReduceAnimations } = usePerformanceMode();
    const { lodDistances, tier } = useThreeQuality();
    const targetScale = useMemo(() => new THREE.Vector3(1, 1, 1), []);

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
            lodRef.current = undefined;
            lodObject.levels.forEach((level) => {
                if (level.object.geometry && typeof level.object.geometry.dispose === 'function') {
                    level.object.geometry.dispose();
                }

                const material = level.object.material;
                if (Array.isArray(material)) {
                    material.forEach((entry) => {
                        if (entry && typeof entry.dispose === 'function') {
                            entry.dispose();
                        }
                    });
                } else if (material && typeof material.dispose === 'function') {
                    material.dispose();
                }
            });
        };
    }, [lodObject]);

    useFrame((state, delta) => {
        if (!groupRef.current || !lodRef.current) return;

        const elapsed = state.clock.elapsedTime;
        if (shouldReduceAnimations && !performanceOptimizer.throttleFrameUpdates(elapsed, 2))
            return;

        if (autoRotate) {
            const speed = isMobile ? 0.24 : tier === 'high' ? 0.48 : 0.34;
            groupRef.current.rotation.y += delta * speed;
            groupRef.current.rotation.x += delta * speed * 0.35;
        }

        if (hovered && !shouldReduceAnimations) {
            const scale = 1 + Math.sin(elapsed * 2) * 0.08;
            groupRef.current.scale.setScalar(scale);
        } else {
            groupRef.current.scale.lerp(targetScale, 0.08);
        }

        lodRef.current.update(state.camera);
    });

    return (
        <Float
            speed={isMobile ? 1 : 1.8}
            rotationIntensity={isMobile ? 0.18 : 0.45}
            floatIntensity={isMobile ? 0.16 : 0.42}
            enabled={!shouldReduceAnimations}
        >
            <group
                ref={groupRef}
                onPointerOver={() => !isMobile && setHovered(true)}
                onPointerOut={() => setHovered(false)}
            >
                <primitive object={lodObject} />
            </group>
        </Float>
    );
}
