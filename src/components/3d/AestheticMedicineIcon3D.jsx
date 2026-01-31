import { useRef, useState, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, MeshTransmissionMaterial } from '@react-three/drei';
import { motion } from 'framer-motion';
import * as THREE from 'three';

// Elegant 3D Lotus Flower for Aesthetic Medicine
function LotusFlower({ isHovered }) {
    const groupRef = useRef();
    const innerRef = useRef();
    const glowRef = useRef();

    // Create petal geometry
    const petalShape = useMemo(() => {
        const shape = new THREE.Shape();
        shape.moveTo(0, 0);
        shape.bezierCurveTo(0.15, 0.3, 0.1, 0.7, 0, 1);
        shape.bezierCurveTo(-0.1, 0.7, -0.15, 0.3, 0, 0);
        return shape;
    }, []);

    const petalGeometry = useMemo(() => {
        return new THREE.ExtrudeGeometry(petalShape, {
            depth: 0.08,
            bevelEnabled: true,
            bevelThickness: 0.02,
            bevelSize: 0.02,
            bevelSegments: 3,
        });
    }, [petalShape]);

    // Animation
    useFrame((state) => {
        const time = state.clock.getElapsedTime();

        if (groupRef.current) {
            // Gentle rotation
            groupRef.current.rotation.y = Math.sin(time * 0.5) * 0.1;

            // Hover effects
            if (isHovered) {
                groupRef.current.rotation.y += Math.sin(time * 2) * 0.05;
                groupRef.current.scale.lerp(new THREE.Vector3(1.15, 1.15, 1.15), 0.08);
            } else {
                groupRef.current.scale.lerp(new THREE.Vector3(1, 1, 1), 0.08);
            }
        }

        // Inner glow pulse
        if (glowRef.current) {
            const intensity = isHovered ? 0.8 + Math.sin(time * 3) * 0.2 : 0.4;
            glowRef.current.material.opacity = intensity * 0.3;
        }

        // Inner core animation
        if (innerRef.current) {
            innerRef.current.rotation.y = time * 0.8;
            const scale = isHovered ? 1.2 + Math.sin(time * 4) * 0.1 : 1;
            innerRef.current.scale.setScalar(scale);
        }
    });

    const petalCount = 8;
    const layerCount = 2;

    // Purple/plum color palette
    const colors = {
        outer: '#9b7fb2',
        inner: '#c9a8d8',
        core: '#7c5a91',
        glow: '#d4c1e0',
    };

    return (
        <Float
            speed={1.5}
            rotationIntensity={isHovered ? 0.4 : 0.1}
            floatIntensity={isHovered ? 0.3 : 0.15}
        >
            <group ref={groupRef}>
                {/* Glow sphere */}
                <mesh ref={glowRef} scale={1.8}>
                    <sphereGeometry args={[0.5, 32, 32]} />
                    <meshBasicMaterial
                        color={colors.glow}
                        transparent
                        opacity={0.2}
                        blending={THREE.AdditiveBlending}
                    />
                </mesh>

                {/* Outer petals layer */}
                {[...Array(petalCount)].map((_, i) => {
                    const angle = (i / petalCount) * Math.PI * 2;
                    return (
                        <mesh
                            key={`outer-${i}`}
                            geometry={petalGeometry}
                            position={[
                                Math.cos(angle) * 0.15,
                                -0.1,
                                Math.sin(angle) * 0.15,
                            ]}
                            rotation={[
                                Math.PI * 0.35,
                                angle + Math.PI,
                                0,
                            ]}
                            scale={0.55}
                        >
                            <meshStandardMaterial
                                color={colors.outer}
                                roughness={0.3}
                                metalness={0.2}
                                emissive={colors.outer}
                                emissiveIntensity={isHovered ? 0.3 : 0.1}
                            />
                        </mesh>
                    );
                })}

                {/* Inner petals layer */}
                {[...Array(petalCount)].map((_, i) => {
                    const angle = (i / petalCount) * Math.PI * 2 + Math.PI / petalCount;
                    return (
                        <mesh
                            key={`inner-${i}`}
                            geometry={petalGeometry}
                            position={[
                                Math.cos(angle) * 0.08,
                                0.05,
                                Math.sin(angle) * 0.08,
                            ]}
                            rotation={[
                                Math.PI * 0.25,
                                angle + Math.PI,
                                0,
                            ]}
                            scale={0.4}
                        >
                            <meshStandardMaterial
                                color={colors.inner}
                                roughness={0.2}
                                metalness={0.3}
                                emissive={colors.inner}
                                emissiveIntensity={isHovered ? 0.4 : 0.15}
                            />
                        </mesh>
                    );
                })}

                {/* Center core */}
                <mesh ref={innerRef} position={[0, 0.15, 0]}>
                    <dodecahedronGeometry args={[0.12, 0]} />
                    <meshStandardMaterial
                        color={colors.core}
                        roughness={0.1}
                        metalness={0.5}
                        emissive={colors.core}
                        emissiveIntensity={isHovered ? 0.6 : 0.2}
                    />
                </mesh>

                {/* Glass overlay effect on hover */}
                {isHovered && (
                    <mesh scale={1.2}>
                        <sphereGeometry args={[0.45, 32, 32]} />
                        <meshPhysicalMaterial
                            color="#ffffff"
                            transparent
                            opacity={0.1}
                            roughness={0}
                            metalness={0}
                            transmission={0.9}
                            thickness={0.5}
                        />
                    </mesh>
                )}
            </group>
        </Float>
    );
}

// Elegant particle ring on hover
function ElegantRing({ isHovered }) {
    const ringRef = useRef();

    useFrame((state) => {
        if (ringRef.current) {
            ringRef.current.rotation.z = state.clock.getElapsedTime() * 0.3;
            ringRef.current.material.opacity = isHovered ? 0.4 : 0;
        }
    });

    return (
        <mesh ref={ringRef} position={[0, 0, -0.3]} rotation={[0, 0, 0]}>
            <ringGeometry args={[0.7, 0.75, 64]} />
            <meshBasicMaterial
                color="#c9a8d8"
                transparent
                opacity={0}
                side={THREE.DoubleSide}
            />
        </mesh>
    );
}

// Main exported component
export function AestheticMedicineIcon3D({ isActive = false }) {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <motion.div
            className="relative w-full h-full bg-white rounded-xl overflow-hidden"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
        >
            <Canvas
                camera={{ position: [0, 0.5, 2], fov: 45 }}
                gl={{
                    antialias: true,
                    alpha: true,
                    powerPreference: 'high-performance',
                }}
                style={{ background: 'white' }}
            >
                {/* Soft ambient lighting */}
                <ambientLight intensity={0.6} />

                {/* Key light */}
                <directionalLight
                    position={[3, 3, 3]}
                    intensity={0.8}
                    color="#ffffff"
                />

                {/* Fill light with purple tint */}
                <pointLight
                    position={[-2, 1, 2]}
                    intensity={0.4}
                    color="#c9a8d8"
                />

                {/* Rim light */}
                <pointLight
                    position={[0, -2, -2]}
                    intensity={0.3}
                    color="#9b7fb2"
                />

                {/* Enhanced lighting on hover */}
                {(isHovered || isActive) && (
                    <>
                        <spotLight
                            position={[0, 3, 2]}
                            intensity={0.5}
                            color="#d4c1e0"
                            angle={0.6}
                            penumbra={1}
                        />
                        <pointLight
                            position={[0, 0, 2]}
                            intensity={0.3}
                            color="#ffffff"
                        />
                    </>
                )}

                {/* Main lotus flower */}
                <LotusFlower isHovered={isHovered || isActive} />

                {/* Elegant ring */}
                <ElegantRing isHovered={isHovered || isActive} />
            </Canvas>

            {/* Subtle CSS glow on hover */}
            <div
                className={`absolute inset-0 pointer-events-none transition-opacity duration-500 ${isHovered ? 'opacity-100' : 'opacity-0'
                    }`}
                style={{
                    background: 'radial-gradient(circle at 50% 50%, rgba(201, 168, 216, 0.15) 0%, transparent 60%)',
                }}
            />
        </motion.div>
    );
}

export default AestheticMedicineIcon3D;
