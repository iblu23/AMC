'use client';

import React, { useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import { PremiumBackgroundFallback } from '@/components/3d/PremiumBackground';

/**
 * next/dynamic with ssr:false — the canonical Next.js 15 way to load
 * client-only Three.js code. No double-RAF hack needed; the dynamic
 * import is evaluated only on the client, well after hydration.
 */
const PremiumBackground3D = dynamic(
    () =>
        import('@/components/3d/PremiumBackground').then(
            (mod) => mod.PremiumBackground
        ),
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

    const handleError = useCallback(() => {
        setHasError(true);
    }, []);

    if (hasError) {
        return <PremiumBackgroundFallback />;
    }

    return (
        <ErrorBoundary onError={handleError}>
            <PremiumBackground3D />
        </ErrorBoundary>
    );
}

/**
 * Error boundary for catching 3D component errors
 */
class ErrorBoundary extends React.Component<
    { children: React.ReactNode; onError: () => void },
    { hasError: boolean }
> {
    constructor(props: { children: React.ReactNode; onError: () => void }) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error: Error) {
        console.error('SafePremiumBackground caught error:', error);
        this.props.onError();
    }

    render() {
        if (this.state.hasError) {
            return <PremiumBackgroundFallback />;
        }
        return this.props.children;
    }
}
