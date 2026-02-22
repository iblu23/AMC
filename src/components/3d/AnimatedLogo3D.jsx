import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text3D, Center, MeshTransmissionMaterial } from '@react-three/drei';
import helvetiker from 'three/examples/fonts/helvetiker_regular.typeface.json';

export function AnimatedLogo3D({ text = 'AMC', color = '#4f46e5' }) {
    const groupRef = useRef();

    useFrame((state) => {
        if (groupRef.current) {
            groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.3;
            groupRef.current.position.y = Math.sin(state.clock.elapsedTime) * 0.2;
        }
    });

    return (
        <group ref={groupRef}>
            <Center>
                <Text3D
                    font={helvetiker}
                    size={1.5}
                    height={0.3}
                    curveSegments={12}
                    bevelEnabled
                    bevelThickness={0.02}
                    bevelSize={0.02}
                    bevelOffset={0}
                    bevelSegments={5}
                >
                    {text}
                    <MeshTransmissionMaterial
                        color={color}
                        thickness={0.5}
                        roughness={0.1}
                        transmission={0.9}
                        ior={1.5}
                        chromaticAberration={0.5}
                        backside
                    />
                </Text3D>
            </Center>
        </group>
    );
}
