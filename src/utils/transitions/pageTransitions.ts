import { logger } from '@/lib/client-logger';
/**
 * View Transitions API utilities for smooth page transitions
 * Implements modern browser View Transitions with fallbacks
 */

// Check if View Transitions API is supported
export const supportsViewTransitions = (): boolean => {
    return typeof document !== 'undefined' && 'startViewTransition' in document;
};

// Page transition configurations
export const pageTransitions = {
    default: {
        name: 'page-transition',
        duration: 300,
        easing: 'ease-in-out',
    },
    slide: {
        name: 'slide-transition',
        duration: 400,
        easing: 'cubic-bezier(0.4, 0.0, 0.2, 1)',
    },
    fade: {
        name: 'fade-transition',
        duration: 250,
        easing: 'ease-out',
    },
    scale: {
        name: 'scale-transition',
        duration: 350,
        easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    },
} as const;

export type TransitionType = keyof typeof pageTransitions;

// View transition wrapper function
export const startViewTransition = async (
    callback: () => void | Promise<void>,
    transitionType: TransitionType = 'default'
): Promise<void> => {
    if (!supportsViewTransitions()) {
        // Fallback for browsers without View Transitions API
        await callback();
        return;
    }

    const transition = pageTransitions[transitionType];

    try {
        document.documentElement.style.setProperty(
            '--transition-duration',
            `${transition.duration}ms`
        );
        document.documentElement.style.setProperty('--transition-easing', transition.easing);
        document.documentElement.setAttribute('data-transition', transition.name);

        const viewTransition = (document as any).startViewTransition(async () => {
            await callback();
        });

        // Clean up after animation — fire-and-forget, don't block navigation
        if (viewTransition?.finished) {
            viewTransition.finished
                .then(() => {
                    document.documentElement.removeAttribute('data-transition');
                })
                .catch(() => {
                    document.documentElement.removeAttribute('data-transition');
                });
        }
    } catch (error) {
        logger.warn('View transition failed, falling back to instant navigation:', { error: error });
        await callback();
    }
};

// Enhanced loading states for transitions
export const createTransitionLoader = (text: string = 'Loading...') => {
    const loader = document.createElement('div');
    loader.className =
        'fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm';
    loader.innerHTML = `
    <div class="text-center space-y-4">
      <div class="w-12 h-12 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
      <p class="text-foreground font-medium">${text}</p>
    </div>
  `;

    document.body.appendChild(loader);

    return {
        remove: () => {
            if (loader.parentNode) {
                loader.parentNode.removeChild(loader);
            }
        },
    };
};

// Cross-browser compatibility helpers
export const prefersReducedMotion = (): boolean => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

// Performance-optimized transition helper
export const optimizedTransition = async (
    callback: () => void | Promise<void>,
    options: {
        type?: TransitionType;
        showLoader?: boolean;
        loaderText?: string;
    } = {}
): Promise<void> => {
    const { type = 'default', showLoader = false, loaderText } = options;

    // Skip transitions for users who prefer reduced motion
    if (prefersReducedMotion()) {
        await callback();
        return;
    }

    let loader: { remove: () => void } | null = null;

    try {
        if (showLoader) {
            loader = createTransitionLoader(loaderText);
        }

        await startViewTransition(callback, type);
    } finally {
        if (loader) {
            // Small delay to prevent flash
            setTimeout(() => loader?.remove(), 50);
        }
    }
};

// Route-specific transition configurations
export const getRouteTransition = (from: string, to: string): TransitionType => {
    // Gallery to any page - use scale transition
    if (from.includes('/gallery')) {
        return 'scale';
    }

    // Home to any page - use slide transition
    if (from === '/' && to !== '/') {
        return 'slide';
    }

    // Any page to home - use fade transition
    if (from !== '/' && to === '/') {
        return 'fade';
    }

    // Default transition for all other cases
    return 'default';
};

// Initialize View Transitions CSS
export const initializeViewTransitionsCSS = (): void => {
    if (!supportsViewTransitions()) return;

    const style = document.createElement('style');
    style.id = 'view-transitions-styles';
    style.textContent = `
    /* View Transitions CSS */
    ::view-transition-old(root),
    ::view-transition-new(root) {
      animation-duration: var(--transition-duration, 300ms);
      animation-timing-function: var(--transition-easing, ease-in-out);
    }

    /* Default page transition */
    [data-transition="page-transition"] ::view-transition-old(root) {
      animation-name: fade-out;
    }

    [data-transition="page-transition"] ::view-transition-new(root) {
      animation-name: fade-in;
    }

    /* Slide transition */
    [data-transition="slide-transition"] ::view-transition-old(root) {
      animation-name: slide-out-left;
    }

    [data-transition="slide-transition"] ::view-transition-new(root) {
      animation-name: slide-in-right;
    }

    /* Fade transition */
    [data-transition="fade-transition"] ::view-transition-old(root) {
      animation-name: fade-out-scale;
    }

    [data-transition="fade-transition"] ::view-transition-new(root) {
      animation-name: fade-in-scale;
    }

    /* Scale transition */
    [data-transition="scale-transition"] ::view-transition-old(root) {
      animation-name: scale-out;
    }

    [data-transition="scale-transition"] ::view-transition-new(root) {
      animation-name: scale-in;
    }

    /* Animations */
    @keyframes fade-out {
      from { opacity: 1; }
      to { opacity: 0; }
    }

    @keyframes fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes slide-out-left {
      from { transform: translateX(0); }
      to { transform: translateX(-100%); }
    }

    @keyframes slide-in-right {
      from { transform: translateX(100%); }
      to { transform: translateX(0); }
    }

    @keyframes fade-out-scale {
      from { opacity: 1; transform: scale(1); }
      to { opacity: 0; transform: scale(0.95); }
    }

    @keyframes fade-in-scale {
      from { opacity: 0; transform: scale(1.05); }
      to { opacity: 1; transform: scale(1); }
    }

    @keyframes scale-out {
      from { transform: scale(1); opacity: 1; }
      to { transform: scale(0.9); opacity: 0; }
    }

    @keyframes scale-in {
      from { transform: scale(1.1); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }

    /* Reduced motion fallback */
    @media (prefers-reduced-motion: reduce) {
      ::view-transition-old(root),
      ::view-transition-new(root) {
        animation: none !important;
      }
    }
  `;

    document.head.appendChild(style);
};

// Clean up function
export const cleanupViewTransitions = (): void => {
    const existingStyle = document.getElementById('view-transitions-styles');
    if (existingStyle) {
        existingStyle.remove();
    }
};
