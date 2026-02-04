import { Scene3D } from './Scene3D';
import { MedicalModel } from './MedicalModel';
import { ParticleField } from './ParticleField';

export function Hero3D() {
    return (
        <div className="w-full h-[600px] relative">
            <Scene3D cameraPosition={[0, 0, 8]}>
                <ParticleField count={500} color="#4f46e5" />
                <MedicalModel type="sphere" color="#6366f1" autoRotate={true} />
            </Scene3D>
            
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center text-white z-10">
                    <h1 className="text-5xl font-bold mb-4">Art Medical Center</h1>
                    <p className="text-xl">Advanced Medical Care in 3D</p>
                </div>
            </div>
        </div>
    );
}
