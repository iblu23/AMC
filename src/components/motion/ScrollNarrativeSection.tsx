'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { motion, useInView, useScroll, useSpring, useTransform } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MOTION_EASING, MOTION_SPRINGS } from '@/motion/tokens';

type DepthPlane = 'background' | 'midground' | 'foreground';

interface ScrollNarrativeSectionProps {
    children: ReactNode;
    className?: string;
    narrativeId?: string;
    pin?: boolean;
    revealOffset?: number;
    depthPlane?: DepthPlane;
}

const DEPTH_CONFIG: Record<DepthPlane, { velocity: number; z: number; opacityTo: number }> = {
    background: { velocity: 0.08, z: -16, opacityTo: 0.9 },
    midground: { velocity: 0.16, z: 0, opacityTo: 0.95 },
    foreground: { velocity: 0.24, z: 22, opacityTo: 1 },
};

/* Inner component — only mounted when the outer wrapper is near the viewport.
   Keeps useScroll / useSpring / useTransform off the main thread at page load. */
function ScrollNarrativeInner({
    children,
    className,
    narrativeId,
    pin,
    revealOffset,
    depthPlane,
}: Required<Omit<ScrollNarrativeSectionProps, 'children'>> & { children: ReactNode }) {
    const sectionRef = useRef<HTMLDivElement>(null);
    const depth = DEPTH_CONFIG[depthPlane];

    const { scrollYProgress } = useScroll({
        target: sectionRef,
        offset: ['start end', 'end start'],
    });

    const scrubY = useSpring(
        useTransform(scrollYProgress, [0, 1], [revealOffset, -revealOffset * depth.velocity * 6]),
        { ...MOTION_SPRINGS.gentle }
    );

    const scrubOpacity = useSpring(
        useTransform(scrollYProgress, [0, 0.25, 1], [0.2, 1, depth.opacityTo]),
        { ...MOTION_SPRINGS.gentle }
    );

    const scrubZ = useSpring(
        useTransform(scrollYProgress, [0, 1], [depth.z * 0.5, depth.z]),
        { ...MOTION_SPRINGS.responsive }
    );

    const inView = useInView(sectionRef, { amount: 0.25, once: true, margin: '-10% 0px -10% 0px' });

    return (
        <section
            ref={sectionRef}
            data-scroll-narrative={narrativeId}
            className={pin ? `relative min-h-[160vh] perspective-[1200px] ${className}` : className}
        >
            <motion.div
                className={pin ? 'sticky top-20' : ''}
                style={{
                    y: scrubY,
                    opacity: scrubOpacity,
                    z: scrubZ,
                    transformStyle: 'preserve-3d',
                }}
                initial={{ opacity: 0, y: revealOffset }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{
                    opacity: { duration: 0.5, ease: MOTION_EASING.standard },
                    y: { duration: 0.6, ease: MOTION_EASING.entrance },
                }}
            >
                {children}
            </motion.div>
        </section>
    );
}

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
