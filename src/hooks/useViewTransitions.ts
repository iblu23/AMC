import { useCallback, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { logger } from '@/lib/client-logger';
import {
    optimizedTransition,
    getRouteTransition,
    initializeViewTransitionsCSS,
    cleanupViewTransitions,
    supportsViewTransitions,
    TransitionType,
} from '../utils/transitions/pageTransitions';

interface UseViewTransitionsOptions {
    enabled?: boolean;
    defaultTransition?: TransitionType;
}

interface UseViewTransitionsReturn {
    navigate: (to: string, options?: { replace?: boolean }) => void;
    isTransitioning: boolean;
    supportsTransitions: boolean;
    transitionTo: (callback: () => void | Promise<void>, type?: TransitionType) => void;
}

/**
 * Hook for managing View Transitions API with React Router
 * Provides smooth page transitions with fallbacks for unsupported browsers
 */
export const useViewTransitions = (
    options: UseViewTransitionsOptions = {}
): UseViewTransitionsReturn => {
    const { enabled = true, defaultTransition = 'default' } = options;

    const pathname = usePathname();
    const router = useRouter();
    const previousLocationRef = useRef(pathname ?? '/');

    const supportsTransitions = supportsViewTransitions();

    // Initialize View Transitions CSS on mount
    useEffect(() => {
        if (enabled && supportsTransitions) {
            initializeViewTransitionsCSS();

            return () => {
                cleanupViewTransitions();
            };
        }
        return undefined;
    }, [enabled, supportsTransitions]);

    // Update previous location ref when location changes
    useEffect(() => {
        previousLocationRef.current = pathname ?? '/';
    }, [pathname]);

    // Enhanced navigate function with fire-and-forget visual transitions.
    const navigateWithTransition = useCallback(
        (to: string, navigateOptions?: { replace?: boolean }): void => {
            if (!enabled) {
                if (navigateOptions?.replace) {
                    router.replace(to);
                } else {
                    router.push(to);
                }
                return;
            }

            try {
                const from = previousLocationRef.current;
                const transitionType = getRouteTransition(from, to);

                optimizedTransition(
                    () => {
                        if (navigateOptions?.replace) {
                            router.replace(to);
                        } else {
                            router.push(to);
                        }
                    },
                    {
                        type: transitionType,
                    }
                );
            } catch (error) {
                logger.warn('Navigation transition failed:', { error });
                if (navigateOptions?.replace) {
                    router.replace(to);
                } else {
                    router.push(to);
                }
            }
        },
        [enabled, router]
    );

    // Generic transition wrapper. Callback execution is never awaited by callers.
    const transitionTo = useCallback(
        (callback: () => void | Promise<void>, type: TransitionType = defaultTransition): void => {
            if (!enabled) {
                try {
                    const result = callback();
                    if (result && typeof result.then === 'function') {
                        result.catch((error) => {
                            logger.warn('Async transition callback failed:', { error });
                        });
                    }
                } catch (error) {
                    logger.warn('Transition callback failed:', { error });
                }
                return;
            }

            optimizedTransition(callback, {
                type,
            });
        },
        [enabled, defaultTransition]
    );

    return {
        navigate: navigateWithTransition,
        isTransitioning: false,
        supportsTransitions,
        transitionTo,
    };
};

// withViewTransitions HOC removed - unused and incompatible with .ts extension
/**
 * Hook for transition-aware link components
 */
export const useTransitionLink = (
    to: string,
    _options?: {
        replace?: boolean;
        transitionType?: TransitionType;
    }
) => {
    useViewTransitions();

    const handleClick = useCallback((_event: React.MouseEvent<HTMLAnchorElement>) => {
        // Let Next.js Link handle navigation immediately. View-transition CSS can remain loaded,
        // but clicks are no longer intercepted or delayed by custom navigation logic.
    }, []);

    return {
        href: to,
        onClick: handleClick,
        'aria-disabled': false,
        'data-transitioning': false,
    };
};
