import { useCallback, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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
    navigate: (to: string, options?: { replace?: boolean; state?: any }) => Promise<void>;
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

    const location = useLocation();
    const navigate = useNavigate();
    const isTransitioningRef = useRef(false);
    const previousLocationRef = useRef(location.pathname);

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
        previousLocationRef.current = location.pathname;
    }, [location.pathname]);

    // Enhanced navigate function with transitions
    const navigateWithTransition = useCallback(
        async (to: string, navigateOptions?: { replace?: boolean; state?: any }): Promise<void> => {
            if (!enabled || isTransitioningRef.current) {
                navigate(to, navigateOptions);
                return;
            }

            isTransitioningRef.current = true;

            try {
                const from = previousLocationRef.current;
                const transitionType = getRouteTransition(from, to);

                await optimizedTransition(
                    () => {
                        navigate(to, navigateOptions);
                    },
                    {
                        type: transitionType,
                        showLoader,
                        loaderText,
                    }
                );
            } catch (error) {
                console.warn('Navigation transition failed:', error);
                navigate(to, navigateOptions);
            } finally {
                // Reset transition state after a brief delay
                setTimeout(() => {
                    isTransitioningRef.current = false;
                }, 100);
            }
        },
        [enabled, navigate, showLoader, loaderText]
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
        state?: any;
        transitionType?: TransitionType;
    }
) => {
    const { navigate, isTransitioning } = useViewTransitions();

    const handleClick = useCallback(
        async (event: React.MouseEvent<HTMLAnchorElement>) => {
            event.preventDefault();

            if (isTransitioning) return;

            await navigate(to, {
                replace: options?.replace,
                state: options?.state,
            });
        },
        [navigate, to, options, isTransitioning]
    );

    return {
        href: to,
        onClick: handleClick,
        'aria-disabled': isTransitioning,
        'data-transitioning': isTransitioning,
    };
};
