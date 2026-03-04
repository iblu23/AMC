'use client';

import { type ReactNode, useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { usePathname } from 'next/navigation';
import { MOTION_EASING, MOTION_SPRINGS, getStateAwareTiming } from '@/motion/tokens';

interface PageTransitionOrchestratorProps {
    children: ReactNode;
    segment?: string;
}

export function PageTransitionOrchestrator({
    children,
    segment = 'default',
}: PageTransitionOrchestratorProps) {
    const pathname = usePathname() ?? '/';
    const previousPathname = useRef(pathname);
    const prefersReducedMotion = useReducedMotion();

    const timing = useMemo(
        () => getStateAwareTiming(previousPathname.current, pathname),
        [pathname]
    );

    useEffect(() => {
        previousPathname.current = pathname;
    }, [pathname]);

    useEffect(() => {
        const root = document.documentElement;
        root.setAttribute('data-motion-nav-direction', timing.direction);
        root.style.setProperty('--motion-route-duration', `${timing.duration}s`);
        root.style.setProperty('--motion-route-ease', `cubic-bezier(${timing.easing.join(',')})`);
        return () => {
            root.removeAttribute('data-motion-nav-direction');
            root.style.removeProperty('--motion-route-duration');
            root.style.removeProperty('--motion-route-ease');
        };
    }, [timing.direction, timing.duration, timing.easing]);

    if (prefersReducedMotion) {
        return <>{children}</>;
    }

    return (
        <LayoutGroup id={`route-layout-${segment}`}>
            <AnimatePresence mode="wait" initial={false}>
                <motion.div
                    key={pathname}
                    layout
                    layoutId={`route-shell-${segment}`}
                    initial={{ opacity: 0, y: 24, scale: 0.995 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -12, scale: 0.992 }}
                    transition={{
                        opacity: {
                            duration: timing.duration,
                            ease: MOTION_EASING.standard,
                        },
                        y: {
                            duration: timing.duration,
                            ease: timing.easing,
                        },
                        scale: MOTION_SPRINGS.gentle,
                    }}
                >
                    <motion.div
                        layout
                        layoutId={`route-content-${segment}`}
                        transition={{
                            layout: {
                                ...MOTION_SPRINGS.balanced,
                            },
                        }}
                    >
                        {children}
                    </motion.div>
                </motion.div>
            </AnimatePresence>
        </LayoutGroup>
    );
}
