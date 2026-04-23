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
    showLoader?: boolean;
    loaderText?: string;
}

interface UseViewTransitionsReturn {
    navigate: (to: string, options?: { replace?: boolean }) => Promise<void>;
    isTransitioning: boolean;
    supportsTransitions: boolean;
    transitionTo: (callback: () => void | Promise<void>, type?: TransitionType) => Promise<void>;
}

/**
 * Hook for managing View Transitions API with React Router
 * Provides smooth page transitions with fallbacks for unsupported browsers
 */
export const useViewTransitions = (
    options: UseViewTransitionsOptions = {}
): UseViewTransitionsReturn => {
    const {
        enabled = true,
        defaultTransition = 'default',
        showLoader = false,
        loaderText = 'Loading...',
    } = options;

    const pathname = usePathname();
    const router = useRouter();
    const isTransitioningRef = useRef(false);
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

    // Enhanced navigate function with transitions
    const navigateWithTransition = useCallback(
        async (to: string, navigateOptions?: { replace?: boolean }): Promise<void> => {
            if (!enabled || isTransitioningRef.current) {
                if (navigateOptions?.replace) {
                    router.replace(to);
                } else {
                    router.push(to);
                }
                return;
            }

            isTransitioningRef.current = true;

            try {
                const from = previousLocationRef.current;
                const transitionType = getRouteTransition(from, to);

                await optimizedTransition(
                    () => {
                        if (navigateOptions?.replace) {
                            router.replace(to);
                        } else {
                            router.push(to);
                        }
                    },
                    {
                        type: transitionType,
                        showLoader,
                        loaderText,
                    }
                );
            } catch (error) {
                logger.warn('Navigation transition failed:', { error });
                if (navigateOptions?.replace) {
                    router.replace(to);
                } else {
                    router.push(to);
                }
            } finally {
                // Reset transition state after a brief delay
                setTimeout(() => {
                    isTransitioningRef.current = false;
                }, 100);
            }
        },
        [enabled, router, showLoader, loaderText]
    );

    // Generic transition wrapper
    const transitionTo = useCallback(
        async (
            callback: () => void | Promise<void>,
            type: TransitionType = defaultTransition
        ): Promise<void> => {
            if (!enabled) {
                await callback();
                return;
            }

            isTransitioningRef.current = true;

            try {
                await optimizedTransition(callback, {
                    type,
                    showLoader,
                    loaderText,
                });
            } finally {
                setTimeout(() => {
                    isTransitioningRef.current = false;
                }, 100);
            }
        },
        [enabled, defaultTransition, showLoader, loaderText]
    );

    return {
        navigate: navigateWithTransition,
        isTransitioning: isTransitioningRef.current,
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
    options?: {
        replace?: boolean;
        transitionType?: TransitionType;
    }
) => {
    const { navigate, supportsTransitions } = useViewTransitions();
    const localTransitioningRef = useRef(false);

    const handleClick = useCallback(
        (event: React.MouseEvent<HTMLAnchorElement>) => {
            /* Browsers without View Transitions (Safari < 18, Firefox) get no
               benefit from intercepting the click — yielding control back to
               Next's native <Link> is materially faster for INP (saves the
               50-150ms React scheduler round-trip + the 100ms debounce gate). */
            if (!supportsTransitions) {
                return;
            }

            // Honour modifier clicks / non-primary buttons the native way.
            if (
                event.defaultPrevented ||
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
            ) {
                return;
            }

            event.preventDefault();
            if (localTransitioningRef.current) return;

            localTransitioningRef.current = true;
            navigate(to, { replace: options?.replace }).finally(() => {
                localTransitioningRef.current = false;
            });
        },
        [navigate, to, options, supportsTransitions]
    );

    return {
        href: to,
        onClick: handleClick,
        'aria-disabled': false,
        'data-transitioning': false,
    };
};
