'use client';

import { type CSSProperties, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { MOTION_SPRINGS } from '@/motion/tokens';

interface SharedElementProps {
    children: ReactNode;
    layoutId: string;
    className?: string;
    style?: CSSProperties;
}

export function SharedElement({ children, layoutId, className, style }: SharedElementProps) {
    const prefersReducedMotion = useReducedMotion();

    if (prefersReducedMotion) {
        return <div className={className}>{children}</div>;
    }

    return (
        <motion.div
            layout
            layoutId={layoutId}
            className={className}
            style={{
                ...style,
                viewTransitionName: layoutId,
            }}
            transition={{
                layout: {
                    ...MOTION_SPRINGS.balanced,
                },
            }}
        >
            {children}
        </motion.div>
    );
}
