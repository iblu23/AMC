'use client';

import { memo, useRef, useEffect, useState, type ReactNode } from 'react';

/**
 * Reusable viewport-triggered entrance animation using hardware-accelerated
 * properties only (transform: translate3d, opacity). Zero layout shift.
 *
 * Uses IntersectionObserver directly — no extra dependencies.
 */

type AnimationVariant = 'fadeUp' | 'fadeIn' | 'fadeLeft' | 'fadeRight' | 'scaleIn';

interface AnimatedSectionProps {
    children: ReactNode;
    variant?: AnimationVariant;
    delay?: number;
    duration?: number;
    className?: string;
    as?: React.ElementType;
    threshold?: number;
    once?: boolean;
    staggerIndex?: number;
    staggerDelay?: number;
}

const variantStyles: Record<AnimationVariant, { from: string; to: string }> = {
    fadeUp: {
        from: 'translate3d(0, 24px, 0) scale(1)',
        to: 'translate3d(0, 0, 0) scale(1)',
    },
    fadeIn: {
        from: 'translate3d(0, 0, 0) scale(1)',
        to: 'translate3d(0, 0, 0) scale(1)',
    },
    fadeLeft: {
        from: 'translate3d(-24px, 0, 0) scale(1)',
        to: 'translate3d(0, 0, 0) scale(1)',
    },
    fadeRight: {
        from: 'translate3d(24px, 0, 0) scale(1)',
        to: 'translate3d(0, 0, 0) scale(1)',
    },
    scaleIn: {
        from: 'translate3d(0, 0, 0) scale(0.95)',
        to: 'translate3d(0, 0, 0) scale(1)',
    },
};

const AnimatedSection = memo<AnimatedSectionProps>(
    ({
        children,
        variant = 'fadeUp',
        delay = 0,
        duration = 500,
        className = '',
        as: Tag = 'div',
        threshold = 0.15,
        once = true,
        staggerIndex = 0,
        staggerDelay = 80,
    }) => {
        const ref = useRef<HTMLElement>(null);
        const [isVisible, setIsVisible] = useState(false);

        useEffect(() => {
            const el = ref.current;
            if (!el) return;

            // Respect prefers-reduced-motion
            const prefersReduced = window.matchMedia(
                '(prefers-reduced-motion: reduce)'
            ).matches;
            if (prefersReduced) {
                setIsVisible(true);
                return;
            }

            const observer = new IntersectionObserver(
                ([entry]) => {
                    if (entry.isIntersecting) {
                        setIsVisible(true);
                        if (once) observer.unobserve(el);
                    } else if (!once) {
                        setIsVisible(false);
                    }
                },
                { threshold, rootMargin: '0px 0px -40px 0px' }
            );

            observer.observe(el);
            return () => observer.disconnect();
        }, [threshold, once]);

        const totalDelay = delay + staggerIndex * staggerDelay;
        const styles = variantStyles[variant];

        const Component = Tag as React.ElementType;

        return (
            <Component
                ref={ref}
                className={className}
                style={{
                    opacity: isVisible ? 1 : 0,
                    transform: isVisible ? styles.to : styles.from,
                    transition: `opacity ${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${totalDelay}ms, transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${totalDelay}ms`,
                    willChange: isVisible ? 'auto' : 'opacity, transform',
                    backfaceVisibility: 'hidden' as const,
                }}
            >
                {children}
            </Component>
        );
    }
);

AnimatedSection.displayName = 'AnimatedSection';

export default AnimatedSection;
