'use client';

/**
 * Motion Optimizations for /konsultacja Page
 * 
 * AMC 21-System Mesh Implementation:
 * - System 10 (Performance): Reduced bundle + GPU optimization
 * - System 11 (UX Polish): Preserved premium feel
 * - System 16 (Brand): Maintained glassmorphism motion
 * 
 * Strategy:
 * 1. LazyMotion: Load framer-motion features on-demand (saves ~20KB)
 * 2. CSS Transitions: Replace simple opacity/translateY animations
 * 3. GPU Hints: will-change + translate3d for compositor layers
 * 4. Reduced Motion: Respect user preferences
 */

import type { ReactNode } from 'react';
import { LazyMotion, domAnimation, m } from 'framer-motion';

// ─────────────────────────────────────────────────────────────────────────────
// CSS Transition Components (Zero JS bundle cost)
// ─────────────────────────────────────────────────────────────────────────────

interface FadeInProps {
    children: ReactNode;
    delay?: number;
    duration?: number;
    y?: number;
    className?: string;
}

/**
 * CSS-only fade-in with translateY
 * Replaces: <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} />
 * 
 * GPU Optimized: Uses translate3d for compositor layer promotion
 */
export function FadeInCSS({
    children,
    delay = 0,
    duration = 0.28,
    y = 12,
    className = '',
}: FadeInProps) {
    return (
        <div
            className={`fade-in-optimized ${className}`}
            style={{
                // Initial state set via CSS custom properties for hydration safety
                ['--fade-delay' as string]: `${delay}s`,
                ['--fade-duration' as string]: `${duration}s`,
                ['--fade-y' as string]: `${y}px`,
                // GPU layer promotion
                transform: 'translate3d(0, 0, 0)',
                willChange: 'opacity, transform',
            }}
        >
            {children}
        </div>
    );
}

interface HoverLiftProps {
    children: ReactNode;
    className?: string;
}

/**
 * CSS-only hover lift effect
 * Replaces: framer-motion whileHover={{ y: -4 }}
 * 
 * Matches AMC glassmorphism hover patterns exactly
 */
export function HoverLiftCSS({ children, className = '' }: HoverLiftProps) {
    return (
        <div className={`hover-lift-optimized ${className}`}>{children}</div>
    );
}

interface GlowPulseProps {
    children: ReactNode;
    className?: string;
}

/**
 * CSS-only glow pulse for selected states
 * Replaces: framer-motion animate for selection indicators
 */
export function GlowPulseCSS({ children, className = '' }: GlowPulseProps) {
    return (
        <div className={`glow-pulse-optimized ${className}`}>{children}</div>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// LazyMotion Wrapper (Load framer-motion only when needed)
// ─────────────────────────────────────────────────────────────────────────────

interface LazyMotionProviderProps {
    children: ReactNode;
}

/**
 * LazyMotion Provider
 * Loads framer-motion DOM features on-demand (saves ~20KB initial bundle)
 * 
 * Usage: Wrap your app or page with this provider, then use 'm' components
 * instead of 'motion' components for reduced bundle size.
 */
export function LazyMotionProvider({ children }: LazyMotionProviderProps) {
    return (
        <LazyMotion features={domAnimation} strict>
            {children}
        </LazyMotion>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// Motion Component Exports (LazyMotion-compatible)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Optimized motion components using 'm' (motion) from LazyMotion
 * These work within LazyMotion provider with reduced bundle size
 */
export const Motion = {
    div: m.div,
    button: m.button,
    li: m.li,
    ul: m.ul,
};

// ─────────────────────────────────────────────────────────────────────────────
// Animation Presets (AMC Brand Consistency)
// ─────────────────────────────────────────────────────────────────────────────

export const AMC_ANIMATION_PRESETS = {
    /** Subtle entrance - used for doctor cards appearing */
    entrance: {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.28, ease: 'easeOut' },
    },

    /** Hover lift - used for interactive cards */
    hoverLift: {
        whileHover: { y: -4 },
        transition: { duration: 0.2, ease: 'easeOut' },
    },

    /** Selection pulse - used for checkmark indicators */
    selectionPulse: {
        initial: { scale: 0.8, opacity: 0 },
        animate: { scale: 1, opacity: 1 },
        transition: { duration: 0.2, ease: 'easeOut' },
    },

    /** Stagger children - for list animations */
    stagger: {
        staggerChildren: 0.05,
        delayChildren: 0.1,
    },
};

// ─────────────────────────────────────────────────────────────────────────────
// Utility Hooks
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Hook to detect reduced motion preference
 * Returns true if user prefers reduced motion
 */
export function useReducedMotion(): boolean {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Get animation props respecting reduced motion
 */
export function getAccessibleAnimation(
    animation: Record<string, unknown>,
    reducedMotion: boolean
): Record<string, unknown> | null {
    if (reducedMotion) {
        // Instant state change, no animation
        return {
            ...animation,
            transition: { duration: 0 },
        };
    }
    return animation;
}

// ─────────────────────────────────────────────────────────────────────────────
// CSS Keyframes Injection
// Add to global CSS or use CSS-in-JS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * CSS Keyframes for optimized animations
 * Inject via <style> tag or add to globals.css
 */
export const AMC_OPTIMIZED_ANIMATIONS_CSS = `
/* Fade In Up - replaces framer-motion entrance */
@keyframes fadeInUp {
    from {
        opacity: 0;
        transform: translate3d(0, 12px, 0);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0);
    }
}

.animate-fade-in-up {
    animation-name: fadeInUp;
    animation-fill-mode: both;
    will-change: opacity, transform;
}

/* GPU-optimized hover lift */
.hover-lift-gpu {
    transition: transform 200ms ease-out, box-shadow 200ms ease-out;
    transform: translate3d(0, 0, 0);
    will-change: transform;
}

.hover-lift-gpu:hover {
    transform: translate3d(0, -4px, 0);
}

/* Glow pulse for selected states */
@keyframes glowPulse {
    0%, 100% {
        filter: drop-shadow(0 0 4px rgba(119, 82, 98, 0.4));
    }
    50% {
        filter: drop-shadow(0 0 8px rgba(119, 82, 98, 0.6));
    }
}

.animate-glow-pulse {
    animation: glowPulse 2s ease-in-out infinite;
}

/* Respect reduced motion preferences */
@media (prefers-reduced-motion: reduce) {
    .animate-fade-in-up,
    .hover-lift-gpu,
    .animate-glow-pulse {
        animation: none !important;
        transition: none !important;
        transform: none !important;
    }
}
`;
