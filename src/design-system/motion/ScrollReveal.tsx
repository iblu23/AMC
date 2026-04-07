/**
 * @file src/design-system/motion/ScrollReveal.tsx
 * @description Wraps children in a Framer Motion viewport-triggered entrance.
 *
 * Respects `prefers-reduced-motion`: when set, renders children statically.
 *
 * @example
 * <ScrollReveal>
 *   <ServiceCard />
 * </ScrollReveal>
 *
 * With stagger index:
 * {items.map((item, i) => (
 *   <ScrollReveal key={item.id} custom={i} delay={0}>
 *     <ProcedureCard {...item} />
 *   </ScrollReveal>
 * ))}
 */

'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { fadeUpVariants } from './variants';

interface ScrollRevealProps {
    /** Content to reveal. */
    children: React.ReactNode;
    /**
     * Stagger index passed as the `custom` prop to fadeUpVariants.
     * Sequential integers produce a cascading entrance effect.
     */
    custom?: number;
    /** Extra per-item delay in seconds, stacked on top of the stagger offset. */
    delay?: number;
    /** Margin around the viewport trigger point. Negative = pre-trigger. */
    rootMargin?: string;
    /** Additional class names applied to the motion wrapper. */
    className?: string;
}

export function ScrollReveal({
    children,
    custom = 0,
    delay = 0,
    rootMargin = '-64px',
    className,
}: ScrollRevealProps) {
    const prefersReducedMotion = useReducedMotion();

    // Skip animation entirely; render children as-is.
    if (prefersReducedMotion) {
        return <>{children}</>;
    }

    return (
        <motion.div
            className={className}
            variants={fadeUpVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: rootMargin }}
            custom={custom}
            // Compose the token-level delay with the caller-supplied per-item offset.
            transition={{ delay }}
        >
            {children}
        </motion.div>
    );
}
