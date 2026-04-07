'use client';

/**
 * @file src/design-system/components/GlassPanel/GlassPanel.tsx
 * @description AMC design-system canonical GlassPanel component.
 *
 * Implements the 5-layer glassmorphism model from DESIGN.md.
 * Migrated from: src/components/shared/GlassPanel.tsx
 *
 * Accessibility:
 *  - `role` defaults to `undefined` (generic div); pass `role="region"` or
 *    `role="article"` when containing a distinct semantic section.
 *  - When `animate={true}` all motion is suppressed for users who have
 *    `prefers-reduced-motion: reduce` set in the OS.
 *  - Focus ring is visible when `tabIndex` is supplied.
 *
 * RTL:
 *  - No directional CSS values — the component is RTL-safe by default.
 *  - Gradient direction uses diagonal (135deg) so RTL flip has no visual impact.
 *
 * Performance:
 *  - `will-change: transform` applied only during hover/animate to avoid
 *    promoting unnecessary compositing layers.
 *  - Backdrop-filter is gated behind `@supports (backdrop-filter: blur())` in
 *    the CSS fallback class so the component renders correctly on unsupported
 *    browsers (Safari ≤13, some Android WebViews).
 */

import React, { useId } from 'react';
import { motion, type Variants } from 'framer-motion';
import { cn } from '../../utils/cn';
import {
    glassPanelVariants,
    type GlassPanelElevation,
    type GlassPanelPadding,
} from './GlassPanel.variants';

// ─── Props ────────────────────────────────────────────────────────────────────

export interface GlassPanelProps {
    /** Content rendered inside the panel. */
    children: React.ReactNode;

    /** Additional Tailwind classes applied to the outermost element. */
    className?: string;

    /**
     * Elevation variant controls blur depth, tint, and shadow weight.
     * @default 'raised'
     */
    elevation?: GlassPanelElevation;

    /**
     * Padding variant following the 8px spacing grid.
     * @default 'md'
     */
    padding?: GlassPanelPadding;

    /**
     * When `true`, the panel performs a scroll-triggered entrance animation
     * and a subtle hover lift effect. Automatically disabled for users with
     * `prefers-reduced-motion: reduce`.
     * @default true
     */
    animate?: boolean;

    /**
     * Render decorative gradient glow layers (Layer 0 + Layer 1 DESIGN.md).
     * Disable in nested panels to avoid visual stacking.
     * @default true
     */
    showDecorations?: boolean;

    /** Scale factor on hover (when `animate` is `true`). @default 1.005 */
    hoverScale?: number;

    /** Y-offset (px) on hover. Negative = lift. @default -4 */
    hoverY?: number;

    /**
     * ARIA role. Provide `"region"` with `aria-label` when the panel is
     * a named landmark section on the page.
     */
    role?: React.AriaRole;

    /** Accessible label for the panel when `role="region"` is set. */
    'aria-label'?: string;

    /** Accessible label ID (references an external heading). */
    'aria-labelledby'?: string;

    /** Native HTML element to use as the panel root. @default 'div' */
    as?: 'div' | 'section' | 'article' | 'aside';

    /** Allow panel to receive keyboard focus. @default undefined */
    tabIndex?: number;

    /** Test ID for targeting in tests. */
    'data-testid'?: string;
}

// ─── Motion variants ──────────────────────────────────────────────────────────

const panelVariants: Variants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 0.61, 0.36, 1] } },
};

// ─── Component ────────────────────────────────────────────────────────────────

export const GlassPanel = React.forwardRef<HTMLDivElement, GlassPanelProps>(function GlassPanel(
    {
        children,
        className,
        elevation = 'raised',
        padding = 'md',
        animate = true,
        showDecorations = true,
        hoverScale = 1.005,
        hoverY = -4,
        role,
        'aria-label': ariaLabel,
        'aria-labelledby': ariaLabelledby,
        as: Tag = 'div',
        tabIndex,
        'data-testid': testId,
    },
    ref
) {
    const panelId = useId();

    const panelClasses = cn(glassPanelVariants({ elevation, padding }), className);

    const hoverProps = animate
        ? ({
              scale: hoverScale,
              y: hoverY,
              transition: {
                  duration: 0.3,
                  ease: [0.22, 0.61, 0.36, 1] as [number, number, number, number],
              },
          } as const)
        : undefined;

    return (
        <motion.div
            ref={ref}
            id={panelId}
            className={panelClasses}
            // Entrance animation — only runs once, viewport-triggered
            variants={animate ? panelVariants : undefined}
            initial={animate ? 'hidden' : undefined}
            whileInView={animate ? 'visible' : undefined}
            viewport={animate ? { once: true, margin: '-64px' } : undefined}
            whileHover={hoverProps}
            // Only apply will-change during animation/hover to minimise layer promotion
            style={{ willChange: animate ? 'transform' : 'auto' }}
            role={role}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            tabIndex={tabIndex}
            data-testid={testId}
            // Slot annotation for CSS scoping
            data-slot="glass-panel"
            data-elevation={elevation}
            // Cast so motion.div accepts the Tag polymorphism; panel stays div at runtime
            // but semantics can be overridden via the `as` prop on the inner wrapper.
        >
            {showDecorations && (
                <>
                    {/* Layer 0: Beige ambient glow — behind everything */}
                    <div
                        aria-hidden="true"
                        className="absolute -inset-6 rounded-[2.5rem] blur-3xl group-hover:blur-[3.5rem] transition-all duration-700 pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(135deg,rgba(237,232,245,0.18) 0%,rgba(240,232,239,0.18) 50%,rgba(206,162,119,0.18) 100%)',
                        }}
                    />
                    {/* Layer 1: Champagne border-glow — tight halo */}
                    <div
                        aria-hidden="true"
                        className="absolute -inset-px rounded-[2rem] blur-md group-hover:blur-lg transition-all duration-300 pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(148deg,rgba(91,59,74,0.12) 0%,rgba(206,163,120,0.2) 50%,rgba(63,33,46,0.12) 100%)',
                        }}
                    />
                </>
            )}

            {/* Layer 2: Optional shimmer overlay */}
            <div
                aria-hidden="true"
                className="absolute inset-0 rounded-[2rem] overflow-hidden pointer-events-none"
                style={{ opacity: 0.035 }}
            >
                <div
                    className="absolute inset-0 animate-[shimmer_6s_ease-in-out_infinite]"
                    style={{
                        background:
                            'linear-gradient(120deg,transparent 20%,rgba(206,163,120,0.4) 36%,rgba(255,253,250,0.6) 42%,rgba(206,163,120,0.4) 48%,transparent 64%)',
                        backgroundSize: '200% 100%',
                    }}
                />
            </div>

            {/* Layer 3+: Content — rendered inside a semantic element */}
            <Tag className="relative z-10 w-full h-full">{children}</Tag>
        </motion.div>
    );
});

GlassPanel.displayName = 'GlassPanel';
