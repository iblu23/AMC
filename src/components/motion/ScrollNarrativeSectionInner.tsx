'use client';

import { type ReactNode, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { MOTION_EASING, MOTION_SPRINGS } from '@/motion/tokens';
import type { DepthPlane } from './ScrollNarrativeSection';

type ScrollNarrativeInnerProps = {
    children: ReactNode;
    className: string;
    narrativeId: string;
    pin: boolean;
    revealOffset: number;
    depthPlane: DepthPlane;
};

const DEPTH_CONFIG: Record<DepthPlane, { z: number; opacityTo: number }> = {
    background: { z: -12, opacityTo: 0.92 },
    midground: { z: 0, opacityTo: 0.96 },
    foreground: { z: 16, opacityTo: 1 },
};

export default function ScrollNarrativeSectionInner({
    children,
    className,
    narrativeId,
    pin,
    revealOffset,
    depthPlane,
}: ScrollNarrativeInnerProps) {
    const sectionRef = useRef<HTMLDivElement>(null);
    const depth = DEPTH_CONFIG[depthPlane];
    const initialMotion = pin
        ? { opacity: 0.2, y: revealOffset, z: depth.z * 0.5 }
        : { opacity: 0.2, y: revealOffset };
    const visibleMotion = pin
        ? { opacity: depth.opacityTo, y: 0, z: depth.z }
        : { opacity: depth.opacityTo, y: 0 };

    const inView = useInView(sectionRef, {
        amount: 0.25,
        once: true,
        margin: '-10% 0px -10% 0px',
    });

    return (
        <section
            ref={sectionRef}
            data-scroll-narrative={narrativeId}
            className={pin ? `relative min-h-[160vh] perspective-[1200px] ${className}` : className}
        >
            <motion.div
                className={pin ? 'sticky top-20' : ''}
                initial={initialMotion}
                animate={inView ? visibleMotion : initialMotion}
                transition={{
                    opacity: { duration: 0.5, ease: MOTION_EASING.standard },
                    y: { duration: 0.6, ease: MOTION_EASING.entrance },
                    ...(pin ? { z: { ...MOTION_SPRINGS.responsive } } : {}),
                }}
                style={{
                    transformStyle: pin ? 'preserve-3d' : 'flat',
                    pointerEvents: 'auto',
                }}
            >
                {children}
            </motion.div>
        </section>
    );
}
