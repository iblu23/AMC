import { lazy, Suspense, useState, useEffect, useRef } from 'react';

const PremiumBackground = lazy(() => import('./3d/PremiumBackground'));

const FallbackBackground = () => (
    <div className="fixed inset-0 -z-10 bg-gradient-to-br from-[#d2c3dd] via-[#e2d5ec] to-[#ffffff] overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#b395ca_0%,transparent_50%)] opacity-30"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,#ffffff_0%,transparent_50%)] opacity-40"></div>
        <div
            className="absolute inset-0 opacity-[0.03] pointer-events-none mix-blend-overlay"
            style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
            }}
        ></div>
    </div>
);

export const LazyBackground = () => {
    return (
        <Suspense fallback={<FallbackBackground />}>
            <PremiumBackground />
        </Suspense>
    );
};

export default LazyBackground;
