'use client';

import React, { useState, useEffect } from 'react';

/**
 * Safe wrapper for PremiumBackground that guards against React reconciler issues
 * This component ensures the 3D background only renders on the client after hydration
 */
export function SafePremiumBackground() {
    const [isClient, setIsClient] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [isSupported, setIsSupported] = useState(true);

    useEffect(() => {
        // Only run on client after hydration
        setIsClient(true);

        // Check WebGL support
        try {
            const canvas = document.createElement('canvas');
            const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
            if (!gl) {
                setIsSupported(false);
            }
        } catch {
            setIsSupported(false);
        }
    }, []);

    // Handle errors from the 3D component
    const handleError = () => {
        setHasError(true);
    };

    // Don't render anything during SSR or if not supported
    if (!isClient || !isSupported || hasError) {
        return (
            <div
                className="fixed inset-0 -z-10 overflow-hidden rounded-[2rem]"
                style={{
                    background: 'linear-gradient(135deg, #ffffff 0%, #e0d5cc 40%, #d5c8bc 70%, #e0d5cc 85%, #ffffff 100%)',
                }}
            >
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(255,255,255,0.8)_0%,transparent_50%)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_80%,rgba(232,223,240,0.6)_0%,transparent_50%)]" />
            </div>
        );
    }

    // Dynamically import and render the actual PremiumBackground
    return (
        <ErrorBoundary onError={handleError}>
            <PremiumBackgroundLoader />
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
            return null;
        }
        return this.props.children;
    }
}

/**
 * Dynamic loader for PremiumBackground
 * Uses lazy loading to prevent SSR issues
 */
function PremiumBackgroundLoader() {
    const [Component, setComponent] = useState<React.ComponentType | null>(null);

    useEffect(() => {
        // Use dynamic import with a slight delay to ensure React is fully initialized
        const loadComponent = async () => {
            try {
                // Small delay to ensure React reconciler is ready
                await new Promise((resolve) => setTimeout(resolve, 100));
                
                // Check if we're in a valid React environment
                if (typeof window === 'undefined' || !window.document) {
                    return;
                }

                const module = await import('@/components/3d/PremiumBackground');
                setComponent(() => module.default || module.PremiumBackground);
            } catch (error) {
                console.error('Failed to load PremiumBackground:', error);
            }
        };

        loadComponent();
    }, []);

    if (!Component) {
        return (
            <div
                className="fixed inset-0 -z-10 overflow-hidden rounded-[2rem]"
                style={{
                    background: 'linear-gradient(135deg, #ffffff 0%, #e0d5cc 40%, #d5c8bc 70%, #e0d5cc 85%, #ffffff 100%)',
                }}
            >
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(255,255,255,0.8)_0%,transparent_50%)]" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_80%,rgba(232,223,240,0.6)_0%,transparent_50%)]" />
            </div>
        );
    }

    return <Component />;
}
