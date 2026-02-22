'use client';

import React, { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { PremiumBackgroundFallback } from '@/components/3d/PremiumBackgroundFallback';
import { WebGLErrorBoundary } from '@/components/WebGLErrorBoundary';
import { detectWebGLSupport } from '@/utils/webgl';

/**
 * next/dynamic with ssr:false — the canonical Next.js 15 way to load
 * client-only Three.js code. No double-RAF hack needed; the dynamic
 * import is evaluated only on the client, well after hydration.
 */
const PremiumBackground3D = dynamic(
    () => import('@/components/3d/PremiumBackground').then((mod) => mod.PremiumBackground),
    {
        ssr: false,
        loading: () => <PremiumBackgroundFallback />,
    }
);

/**
 * Safe wrapper: next/dynamic handles SSR exclusion.
 * ErrorBoundary catches any WebGL / Three.js runtime crash and
 * gracefully falls back to the CSS gradient.
 */
export function SafePremiumBackground() {
    const [hasError, setHasError] = useState(false);
    const [isWebGLSupported, setIsWebGLSupported] = useState(true);
    const [isMounted, setIsMounted] = useState(false);

    const handleError = useCallback(() => {
        setHasError(true);
    }, []);

    useEffect(() => {
        setIsMounted(true);
        setIsWebGLSupported(detectWebGLSupport());

        const preloadThreeScene = () => {
            void import('@/components/3d/PremiumBackground');
        };

        const typedWindow = window as Window & {
            requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
            cancelIdleCallback?: (id: number) => void;
        };

        if (typeof typedWindow.requestIdleCallback === 'function') {
            const idleId = typedWindow.requestIdleCallback(preloadThreeScene, { timeout: 1200 });
            return () => {
                typedWindow.cancelIdleCallback?.(idleId);
            };
        }

        const timeoutId = window.setTimeout(preloadThreeScene, 250);
        return () => window.clearTimeout(timeoutId);
    }, []);

    if (!isMounted || hasError || !isWebGLSupported) {
        return <PremiumBackgroundFallback />;
    }

    return (
        <WebGLErrorBoundary fallback={<PremiumBackgroundFallback />} onError={handleError}>
            <PremiumBackground3D />
        </WebGLErrorBoundary>
    );
}
