'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { WebGLErrorBoundary } from '@/components/WebGLErrorBoundary';
import { detectWebGLSupport } from '@/utils/webgl';

const PrismWebGLBackground = dynamic(() => import('@/components/PrismWebGLBackground'), {
    ssr: false,
    loading: () => (
        <div
            className="absolute inset-0 animate-pulse"
            style={{
                background:
                    'radial-gradient(circle at 20% 20%, rgba(127,102,153,0.16) 0%, rgba(240,232,239,0.12) 45%, rgba(206,162,119,0.1) 100%)',
            }}
            aria-hidden="true"
        />
    ),
});

interface SafePrismWebGLBackgroundProps {
    className?: string;
    style?: React.CSSProperties;
}

export default function SafePrismWebGLBackground({
    className,
    style,
}: SafePrismWebGLBackgroundProps) {
    const [webglSupported, setWebglSupported] = useState(true);

    useEffect(() => {
        setWebglSupported(detectWebGLSupport());
    }, []);

    if (!webglSupported) {
        return (
            <div
                className={className}
                style={{
                    background:
                        'linear-gradient(135deg, rgba(127,102,153,0.12) 0%, rgba(237,232,245,0.14) 55%, rgba(206,162,119,0.12) 100%)',
                    ...style,
                }}
                aria-hidden="true"
            />
        );
    }

    return (
        <WebGLErrorBoundary
            fallback={
                <div
                    className={className}
                    style={{
                        background:
                            'linear-gradient(135deg, rgba(127,102,153,0.12) 0%, rgba(237,232,245,0.14) 55%, rgba(206,162,119,0.12) 100%)',
                        ...style,
                    }}
                    aria-hidden="true"
                />
            }
        >
            <PrismWebGLBackground className={className} style={style} />
        </WebGLErrorBoundary>
    );
}
