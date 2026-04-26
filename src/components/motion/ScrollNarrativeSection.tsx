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

    /* Activate scroll machinery only once the section is near the viewport.
       The framer-motion chunk is loaded by ScrollNarrativeInner after this gate.
       rootMargin of 200px gives a generous lead-time so content is ready
       before the user reaches it, without paying the scroll-subscription cost
       for every off-screen section at page load. */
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
            { rootMargin: '200px 0px 200px 0px', threshold: 0 }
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
