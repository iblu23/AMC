'use client';

import { type ReactNode, useRef } from 'react';
import {
    motion,
    useInView,
    useReducedMotion,
    useScroll,
    useSpring,
    useTransform,
} from 'framer-motion';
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

export function ScrollNarrativeSection({
    children,
    className = '',
    narrativeId,
    pin = false,
    revealOffset = 40,
    depthPlane = 'midground',
}: ScrollNarrativeSectionProps) {
    const sectionRef = useRef<HTMLDivElement>(null);
    const prefersReducedMotion = useReducedMotion();
    const inView = useInView(sectionRef, { amount: 0.25, once: true, margin: '-10% 0px -10% 0px' });
    const depth = DEPTH_CONFIG[depthPlane];

    const { scrollYProgress } = useScroll({
        target: sectionRef,
        offset: ['start end', 'end start'],
    });

    const scrubY = useSpring(
        useTransform(scrollYProgress, [0, 1], [revealOffset, -revealOffset * depth.velocity * 6]),
        {
            ...MOTION_SPRINGS.gentle,
        }
    );

    const scrubOpacity = useSpring(
        useTransform(scrollYProgress, [0, 0.25, 1], [0.2, 1, depth.opacityTo]),
        {
            ...MOTION_SPRINGS.gentle,
        }
    );

    const scrubZ = useSpring(useTransform(scrollYProgress, [0, 1], [depth.z * 0.5, depth.z]), {
        ...MOTION_SPRINGS.responsive,
    });

    if (prefersReducedMotion) {
        return (
            <section ref={sectionRef} data-scroll-narrative={narrativeId} className={className}>
                {children}
            </section>
        );
    }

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
                    opacity: {
                        duration: 0.5,
                        ease: MOTION_EASING.standard,
                    },
                    y: {
                        duration: 0.6,
                        ease: MOTION_EASING.entrance,
                    },
                }}
            >
                {children}
            </motion.div>
        </section>
    );
}
