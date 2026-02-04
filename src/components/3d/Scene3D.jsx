import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import { Suspense } from 'react';

function Loader() {
    return (
        <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
    );
}

export function Scene3D({ children, cameraPosition = [0, 0, 5], enableControls = true }) {
    return (
        <div className="w-full h-full">
            <Canvas shadows>
                <Suspense fallback={null}>
                    <PerspectiveCamera makeDefault position={cameraPosition} />
                    
                    <ambientLight intensity={0.5} />
                    <directionalLight
                        position={[10, 10, 5]}
                        intensity={1}
                        castShadow
                        shadow-mapSize-width={2048}
                        shadow-mapSize-height={2048}
                    />
                    <spotLight
                        position={[-10, 10, -5]}
                        angle={0.3}
                        penumbra={1}
                        intensity={0.5}
                        castShadow
                    />

                    {children}

                    {enableControls && (
                        <OrbitControls
                            enablePan={true}
                            enableZoom={true}
                            enableRotate={true}
                            minDistance={2}
                            maxDistance={20}
                        />
                    )}

                    <Environment preset="city" />
                </Suspense>
            </Canvas>
        </div>
    );
}
