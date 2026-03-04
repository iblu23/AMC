'use client';

import { useEffect, useState } from 'react';
import PhotoGridCarousel from './PhotoGridCarousel';
import { usePerformanceMode } from '@/hooks/useReducedMotion';

interface PageIntroBackgroundProps {
    className?: string;
}

const PageIntroBackground = ({ className = '' }: PageIntroBackgroundProps) => {
    const { isMobile, shouldReduceAnimations } = usePerformanceMode();
    const [showPhotoGrid, setShowPhotoGrid] = useState(false);

    useEffect(() => {
        if (isMobile || shouldReduceAnimations) {
            setShowPhotoGrid(false);
            return;
        }

        const onIdle = () => setShowPhotoGrid(true);

        if ('requestIdleCallback' in window) {
            const idleWindow = window as Window & {
                requestIdleCallback: (
                    callback: () => void,
                    options?: { timeout: number }
                ) => number;
                cancelIdleCallback?: (id: number) => void;
            };

            const idleId = idleWindow.requestIdleCallback(onIdle, { timeout: 1800 });
            return () => idleWindow.cancelIdleCallback?.(idleId);
        }

        const timeoutId = globalThis.setTimeout(onIdle, 1200);
        return () => globalThis.clearTimeout(timeoutId);
    }, [isMobile, shouldReduceAnimations]);

    return (
        <div
            className={`absolute top-0 left-0 right-0 z-0 pointer-events-none overflow-hidden ${className}`}
            style={{
                height: '70vh',
                maskImage: 'linear-gradient(to bottom, black 70%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(to bottom, black 70%, transparent 100%)',
            }}
        >
            {/* 1. Base Gradient - Soft purple and warm beige — matches Hero */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-100/40 via-transparent to-transparent dark:from-purple-900/20" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-amber-50/50 via-transparent to-transparent dark:from-amber-900/10" />

            {/* 2. Photo Grid - Lower opacity for subtle texture — matches Hero */}
            <div className="absolute inset-0 opacity-[0.40] mix-blend-overlay">
                {showPhotoGrid ? <PhotoGridCarousel /> : null}
            </div>

            {/* 3. Vignette & Atmosphere for depth — matches Hero */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white/60 dark:from-black/60 dark:to-black/60 pointer-events-none" />
        </div>
    );
};

export default PageIntroBackground;
