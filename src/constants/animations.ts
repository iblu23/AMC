/**
 * Reusable animation variants for Framer Motion
 * Performance-optimized with mobile-first approach
 */

import {
    prefersReducedMotion as detectReducedMotion,
    isMobile as detectMobile,
} from '../utils/browserDetection';

// Check for reduced motion preference (centralized detection)
const prefersReducedMotion = detectReducedMotion();

// Check for mobile device (centralized: UA + viewport + touch)
const isMobile = detectMobile();

// Animation duration multiplier based on device
const durationMultiplier = prefersReducedMotion ? 0 : isMobile ? 0.6 : 1;

// Optimized spring configs
export const springConfig = {
    fast: { type: 'spring', stiffness: 400, damping: 30 },
    normal: { type: 'spring', stiffness: 300, damping: 25 },
    slow: { type: 'spring', stiffness: 200, damping: 20 },
    gentle: { type: 'spring', stiffness: 100, damping: 15 },
};

// Card hover - desktop only, simplified on mobile
export const cardHover = {
    whileHover: isMobile
        ? undefined
        : {
              scale: 1.05,
              zIndex: 10,
          },
    whileTap: isMobile ? { scale: 0.98 } : undefined,
    transition: {
        type: 'spring',
        stiffness: 600,
        damping: 20,
        duration: 0.2 * durationMultiplier,
    },
};

export const cardHoverSubtle = {
    whileHover: isMobile
        ? undefined
        : {
              scale: 1.02,
              zIndex: 10,
          },
    whileTap: isMobile ? { scale: 0.98 } : undefined,
    transition: {
        type: 'spring',
        stiffness: 400,
        damping: 15,
        duration: 0.15 * durationMultiplier,
    },
};

// Fade in variants - optimized for performance
export const fadeIn = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: 0.3 * durationMultiplier },
};

export const fadeInUp = {
    initial: { opacity: 0, y: prefersReducedMotion ? 0 : 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: prefersReducedMotion ? 0 : -10 },
    transition: { duration: 0.4 * durationMultiplier, ease: 'easeOut' },
};

export const fadeInDown = {
    initial: { opacity: 0, y: prefersReducedMotion ? 0 : -20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: prefersReducedMotion ? 0 : 10 },
    transition: { duration: 0.4 * durationMultiplier, ease: 'easeOut' },
};

// Stagger children - reduced on mobile
export const staggerContainer = {
    initial: {},
    animate: {
        transition: {
            staggerChildren: isMobile ? 0.05 : 0.1,
            delayChildren: 0.1,
        },
    },
};

export const staggerItem = {
    initial: { opacity: 0, y: prefersReducedMotion ? 0 : 15 },
    animate: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.3 * durationMultiplier },
    },
};

// Scale animations - simplified on mobile
export const scaleIn = {
    initial: { opacity: 0, scale: prefersReducedMotion ? 1 : 0.95 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: prefersReducedMotion ? 1 : 0.95 },
    transition: { duration: 0.3 * durationMultiplier, ease: 'easeOut' },
};

// Page transition variants
export const pageTransition = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: 0.2 * durationMultiplier },
};

// Utility to create viewport-triggered animations
export const createViewportAnimation = (delay = 0) => ({
    initial: { opacity: 0, y: prefersReducedMotion ? 0 : 30 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '-50px' },
    transition: {
        duration: 0.5 * durationMultiplier,
        delay: delay * durationMultiplier,
        ease: 'easeOut',
    },
});

// GPU-optimized transform for smooth animations
export const gpuOptimizedStyle = {
    willChange: 'transform',
    transform: 'translateZ(0)',
    backfaceVisibility: 'hidden' as const,
};
