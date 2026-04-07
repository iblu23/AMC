/**
 * @file src/design-system/motion/variants.ts
 * @description Canonical Framer Motion animation variants for AMC.
 *
 * Rules:
 *  1. All entrance variants MUST check `shouldReduceMotion` before
 *     using them in a `<motion.x>` element.
 *  2. Never hard-code timings here — read from `animation.tokens.json`.
 *  3. The `heroEase` cubic-bezier is the only approved easing for premium entrances.
 */

import type { Variants } from 'framer-motion';

// ─── Token-aligned constants ──────────────────────────────────────────────────
// Keep in sync with animation.tokens.json AMC_ANIMATION.hero-ease

export const HERO_EASE = [0.22, 0.61, 0.36, 1] as const;
export const HERO_DURATION = 0.75;
export const SHIMMER_DURATION = 2.2;
export const PANEL_MOUNT_DURATION = 0.55;
export const STAGGER_CHILDREN = 0.12;

// ─── Fade-up (primary entrance) ───────────────────────────────────────────────

/**
 * Use for hero panels, section headings, feature cards.
 * Apply `custom` prop with a stagger index to get sequential entrance.
 *
 * @example
 * <motion.div variants={fadeUpVariants} initial="hidden" animate="visible" custom={0} />
 * <motion.div variants={fadeUpVariants} initial="hidden" animate="visible" custom={1} />
 */
export const fadeUpVariants: Variants = {
    hidden: { opacity: 0, y: 40 },
    visible: (i: number = 0) => ({
        opacity: 1,
        y: 0,
        transition: {
            delay: i * STAGGER_CHILDREN,
            duration: HERO_DURATION,
            ease: HERO_EASE,
        },
    }),
};

// ─── Fade-in (secondary entrance) ─────────────────────────────────────────────

/**
 * Use for overlay panels, modals, trust badges where vertical shift is
 * undesired.
 */
export const fadeInVariants: Variants = {
    hidden: { opacity: 0 },
    visible: (i: number = 0) => ({
        opacity: 1,
        transition: {
            delay: i * STAGGER_CHILDREN,
            duration: PANEL_MOUNT_DURATION,
            ease: HERO_EASE,
        },
    }),
};

// ─── Slide-in from right (drawer / side panel) ────────────────────────────────

/**
 * RTL-aware: flip for `dir="rtl"` by negating `x` in the consumer.
 */
export const slideInRightVariants: Variants = {
    hidden: { opacity: 0, x: 64 },
    visible: {
        opacity: 1,
        x: 0,
        transition: { duration: PANEL_MOUNT_DURATION, ease: HERO_EASE },
    },
    exit: {
        opacity: 0,
        x: 64,
        transition: { duration: 0.25, ease: [0.4, 0, 1, 1] },
    },
};

// ─── Stagger container ────────────────────────────────────────────────────────

/**
 * Wrap a list of child `motion.div` elements to stagger their entrance.
 *
 * @example
 * <motion.ul variants={staggerContainerVariants} initial="hidden" animate="visible">
 *   {items.map(item => (
 *     <motion.li key={item.id} variants={fadeUpVariants}>{item.label}</motion.li>
 *   ))}
 * </motion.ul>
 */
export const staggerContainerVariants: Variants = {
    hidden: {},
    visible: {
        transition: {
            staggerChildren: STAGGER_CHILDREN,
            delayChildren: 0.1,
        },
    },
};

// ─── Panel hover ─────────────────────────────────────────────────────────────

/** Used internally by GlassPanel. Exported for compound components. */
export const panelHoverVariants: Variants = {
    rest: { scale: 1, y: 0 },
    hover: {
        scale: 1.012,
        y: -6,
        transition: { duration: 0.3, ease: HERO_EASE },
    },
};
