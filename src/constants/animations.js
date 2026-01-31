/**
 * Reusable animation variants for Framer Motion
 * Hover-only interactions for responsive, user-initiated feedback
 */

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
