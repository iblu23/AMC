'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export type DepthPlane = 'background' | 'midground' | 'foreground';

interface ScrollNarrativeSectionProps {
    children: ReactNode;
    className?: string;
    narrativeId?: string;
    pin?: boolean;
    revealOffset?: number;
    depthPlane?: DepthPlane;
}

const ScrollNarrativeInner = dynamic(() => import('./ScrollNarrativeSectionInner'), {
    ssr: false,
    loading: () => null,
});

export function ScrollNarrativeSection({
    children,
    className = '',
    narrativeId,
    pin = false,
    revealOffset = 40,
    depthPlane = 'midground',
}: ScrollNarrativeSectionProps) {
    const outerRef = useRef<HTMLDivElement>(null);
    const prefersReducedMotion = useReducedMotion();

    /* Activate motion machinery only once the section is near the viewport.
       The framer-motion chunk is loaded by ScrollNarrativeInner after this gate. */
    const [activated, setActivated] = useState(false);
    useEffect(() => {
        const el = outerRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') {
            setActivated(true);
            return;
        }
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    setActivated(true);
                    observer.disconnect();
                }
            },
            { rootMargin: '80px 0px 120px 0px', threshold: 0.01 }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    if (prefersReducedMotion) {
        return (
            <section ref={outerRef} data-scroll-narrative={narrativeId} className={className}>
                {children}
            </section>
        );
    }

    if (!activated) {
        return (
            <div ref={outerRef} data-scroll-narrative={narrativeId} className={className}>
                {children}
            </div>
        );
    }

    return (
        <ScrollNarrativeInner
            className={className}
            narrativeId={narrativeId ?? ''}
            pin={pin}
            revealOffset={revealOffset}
            depthPlane={depthPlane}
        >
            {children}
        </ScrollNarrativeInner>
    );
}
