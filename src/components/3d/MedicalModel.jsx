import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Box, Sphere, Torus, MeshDistortMaterial, Float } from '@react-three/drei';

export function MedicalModel({ type = 'sphere', color = '#4f46e5', autoRotate = true }) {
    const meshRef = useRef();
    const [hovered, setHovered] = useState(false);

    useFrame((state, delta) => {
        if (autoRotate && meshRef.current) {
            meshRef.current.rotation.y += delta * 0.5;
            meshRef.current.rotation.x += delta * 0.2;
        }
        
        if (hovered && meshRef.current) {
            meshRef.current.scale.x = meshRef.current.scale.y = meshRef.current.scale.z = 
                1 + Math.sin(state.clock.elapsedTime * 2) * 0.1;
        }
    });

    const renderModel = () => {
        switch (type) {
            case 'box':
                return (
                    <Box
                        ref={meshRef}
                        args={[2, 2, 2]}
                        onPointerOver={() => setHovered(true)}
                        onPointerOut={() => setHovered(false)}
                    >
                        <MeshDistortMaterial
                            color={color}
                            attach="material"
                            distort={0.3}
                            speed={2}
                            roughness={0.2}
                            metalness={0.8}
                        />
                    </Box>
                );
            case 'torus':
                return (
                    <Torus
                        ref={meshRef}
                        args={[1.5, 0.5, 16, 100]}
                        onPointerOver={() => setHovered(true)}
                        onPointerOut={() => setHovered(false)}
                    >
                        <MeshDistortMaterial
                            color={color}
                            attach="material"
                            distort={0.4}
                            speed={1.5}
                            roughness={0.1}
                            metalness={0.9}
                        />
                    </Torus>
                );
            default:
                return (
                    <Sphere
                        ref={meshRef}
                        args={[1.5, 64, 64]}
                        onPointerOver={() => setHovered(true)}
                        onPointerOut={() => setHovered(false)}
                    >
                        <MeshDistortMaterial
                            color={color}
                            attach="material"
                            distort={0.5}
                            speed={2}
                            roughness={0.2}
                            metalness={0.8}
                        />
                    </Sphere>
                );
        }
    };

    return (
        <Float
            speed={2}
            rotationIntensity={0.5}
            floatIntensity={0.5}
        >
            {renderModel()}
        </Float>
    );
}
