'use client';

import { Scene3D } from './Scene3D';
import { MedicalModel } from './MedicalModel';
import { ParticleField } from './ParticleField';

export default function CennikIntroScene() {
    return (
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
            <div className="absolute inset-0 opacity-80">
                <Scene3D cameraPosition={[0, 0, 8]} enableControls={false} wakeWindowMs={900}>
                    <ParticleField count={320} color="#866877" />
                    <MedicalModel type="sphere" color="#AE919D" autoRotate />
                </Scene3D>
            </div>

            <div
                className="absolute inset-0"
                style={{
                    background:
                        'radial-gradient(circle at 70% 18%, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.04) 45%, transparent 70%)',
                }}
            />
        </div>
    );
}
