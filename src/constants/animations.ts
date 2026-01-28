/**
 * Reusable animation variants for Framer Motion
 * Centralizes animation logic to reduce duplication and improve maintainability
 */

export const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.6 },
};

export const fadeInDown = {
    initial: { opacity: 0, y: -20 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.6 },
};

export const fadeInLeft = {
    initial: { opacity: 0, x: -20 },
    whileInView: { opacity: 1, x: 0 },
    viewport: { once: true },
    transition: { duration: 0.6 },
};

export const fadeInRight = {
    initial: { opacity: 0, x: 20 },
    whileInView: { opacity: 1, x: 0 },
    viewport: { once: true },
    transition: { duration: 0.6 },
};

export const scaleIn = {
    initial: { opacity: 0, scale: 0.9 },
    whileInView: { opacity: 1, scale: 1 },
    viewport: { once: true },
    transition: { duration: 0.6 },
};

export const cardHover = {
    whileHover: {
        scale: 1.05,
        zIndex: 10,
    },
    transition: {
        type: 'spring',
        stiffness: 600,
        damping: 20,
    },
};

export const cardHoverSubtle = {
    whileHover: {
        scale: 1.02,
        zIndex: 10,
    },
    transition: {
        type: 'spring',
        stiffness: 400,
        damping: 15,
    },
};

export const staggerContainer = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1,
        },
    },
};

export const staggerItem = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
};

/**
 * Creates a delayed animation variant
 * @param delay - Delay in seconds
 * @returns Animation variant with specified delay
 */
export const withDelay = (delay: number) => ({
    initial: { opacity: 0, y: 20 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.6, delay },
});
