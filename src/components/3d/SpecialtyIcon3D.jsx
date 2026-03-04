import { useRef, useState, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useTexture, Float } from '@react-three/drei';
import { motion } from 'framer-motion';
import Image from 'next/image';
import * as THREE from 'three';
import { useAdaptive3DQuality, AdaptiveScenePerformance } from './adaptiveQuality';
import { PremiumBackgroundFallback } from './PremiumBackgroundFallback';

// 3D Icon Plane with hover effects
function IconPlane({ imageUrl, isHovered }) {
    const meshRef = useRef();
    const glowRef = useRef();

    // Load the texture
    const texture = useTexture(imageUrl);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;

    // Animate on each frame
    useFrame((state) => {
        if (!meshRef.current) return;

        const time = state.clock.getElapsedTime();

        // Subtle floating animation
        meshRef.current.position.y = Math.sin(time * 2) * 0.02;

        // Hover effects
        if (isHovered) {
            // Scale up smoothly
            meshRef.current.scale.lerp(new THREE.Vector3(1.15, 1.15, 1.15), 0.1);
            // Rotate slightly
            meshRef.current.rotation.y = Math.sin(time * 3) * 0.1;
            meshRef.current.rotation.x = Math.cos(time * 2) * 0.05;
        } else {
            // Scale back
            meshRef.current.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
            meshRef.current.rotation.y *= 0.95;
            meshRef.current.rotation.x *= 0.95;
        }

        // Glow effect
        if (glowRef.current) {
            glowRef.current.material.opacity = isHovered ? 0.3 + Math.sin(time * 4) * 0.1 : 0.1;
            glowRef.current.scale.lerp(
                new THREE.Vector3(isHovered ? 1.3 : 1.1, isHovered ? 1.3 : 1.1, 1),
                0.1
            );
        }
    });

    return (
        <Float
            speed={2}
            rotationIntensity={isHovered ? 0.3 : 0.1}
            floatIntensity={isHovered ? 0.5 : 0.2}
        >
            {/* Glow plane behind */}
            <mesh ref={glowRef} position={[0, 0, -0.05]}>
                <planeGeometry args={[1.8, 1.8]} />
                <meshBasicMaterial
                    color="#B29B89"
                    transparent
                    opacity={0.1}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>

            {/* Main icon plane */}
            <mesh ref={meshRef}>
                <planeGeometry args={[1.6, 1.6]} />
                <meshStandardMaterial
                    map={texture}
                    transparent
                    side={THREE.DoubleSide}
                    roughness={0.3}
                    metalness={0.1}
                />
            </mesh>

            {/* Particle ring effect on hover */}
            {isHovered && <ParticleRing />}
        </Float>
    );
}

// Animated particle ring for hover effect
function ParticleRing() {
    const ringRef = useRef();

    useFrame((state) => {
        if (ringRef.current) {
            ringRef.current.rotation.z = state.clock.getElapsedTime() * 0.5;
        }
    });

    return (
        <mesh ref={ringRef} position={[0, 0, -0.02]}>
            <ringGeometry args={[0.85, 0.9, 32]} />
            <meshBasicMaterial
                color="#c4ad9d"
                transparent
                opacity={0.4}
                blending={THREE.AdditiveBlending}
            />
        </mesh>
    );
}

// Fallback for loading
function IconFallback({ imageUrl, alt }) {
    return (
        <Image src={imageUrl} alt={alt} fill sizes="120px" className="w-full h-full object-cover" />
    );
}

// Main exported component
export function SpecialtyIcon3D({ imageUrl, alt, isActive }) {
    const [isHovered, setIsHovered] = useState(false);
    const containerRef = useRef();
    const { webglSupported, profile, degradeQuality } = useAdaptive3DQuality();

    if (!webglSupported) {
        return (
            <div className="relative w-full h-full rounded-xl overflow-hidden">
                <PremiumBackgroundFallback fixed={false} className="w-full h-full rounded-xl" />
                <div className="absolute inset-0 p-2">
                    <IconFallback imageUrl={imageUrl} alt={alt} />
                </div>
            </div>
        );
    }

    return (
        <motion.div
            ref={containerRef}
            className="relative w-full h-full"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{
                opacity: 1,
                scale: isActive ? 1.05 : 1,
            }}
            transition={{
                duration: 0.6,
                ease: 'easeOut',
            }}
        >
            <Suspense fallback={<IconFallback imageUrl={imageUrl} alt={alt} />}>
                <Canvas
                    className="w-full h-full"
                    camera={{ position: [0, 0, 2.5], fov: 50 }}
                    gl={{
                        antialias: profile.antialias,
                        alpha: true,
                        powerPreference: 'high-performance',
                    }}
                    dpr={profile.dpr}
                    shadows={profile.shadows}
                    style={{ background: 'transparent' }}
                >
                    <AdaptiveScenePerformance
                        dprRange={profile.dpr}
                        onSustainedDecline={degradeQuality}
                    />
                    {/* Lighting */}
                    <ambientLight intensity={0.8} />
                    <directionalLight
                        position={[2, 2, 2]}
                        intensity={0.6}
                        castShadow={profile.shadows}
                        shadow-mapSize-width={profile.shadowMapSize}
                        shadow-mapSize-height={profile.shadowMapSize}
                    />
                    <pointLight position={[-2, -2, 2]} intensity={0.3} color="#B29B89" />

                    {/* Hover spotlight effect */}
                    {isHovered && (
                        <spotLight
                            position={[0, 0, 3]}
                            intensity={0.5}
                            color="#c4ad9d"
                            angle={0.5}
                            penumbra={1}
                        />
                    )}

                    {/* Main icon */}
                    <IconPlane imageUrl={imageUrl} isHovered={isHovered || isActive} />
                </Canvas>
            </Suspense>

            {/* CSS shine overlay for extra polish */}
            <div
                className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${
                    isHovered ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                    background:
                        'radial-gradient(circle at 30% 30%, rgba(201, 168, 216, 0.2) 0%, transparent 50%)',
                }}
            />
        </motion.div>
    );
}

export default SpecialtyIcon3D;
