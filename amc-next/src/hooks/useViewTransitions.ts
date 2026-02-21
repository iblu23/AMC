import { useCallback, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
    optimizedTransition,
    getRouteTransition,
    initializeViewTransitionsCSS,
    cleanupViewTransitions,
    supportsViewTransitions,
    TransitionType,
} from '@/utils/transitions/pageTransitions';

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
    const previousLocationRef = useRef(pathname);

    const supportsTransitionsVal = supportsViewTransitions();

    useEffect(() => {
        if (enabled && supportsTransitionsVal) {
            initializeViewTransitionsCSS();
            return () => {
                cleanupViewTransitions();
            };
        }
        return undefined;
    }, [enabled, supportsTransitionsVal]);

    useEffect(() => {
        previousLocationRef.current = pathname;
    }, [pathname]);

    const navigateWithTransition = useCallback(
        async (to: string, navOptions?: { replace?: boolean }): Promise<void> => {
            if (!enabled || isTransitioningRef.current) {
                if (navOptions?.replace) {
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
                        if (navOptions?.replace) {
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
                console.warn('Navigation transition failed:', error);
                router.push(to);
            } finally {
                setTimeout(() => {
                    isTransitioningRef.current = false;
                }, 100);
            }
        },
        [enabled, router, showLoader, loaderText]
    );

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
        supportsTransitions: supportsTransitionsVal,
        transitionTo,
    };
};

export const useTransitionLink = (
    to: string,
    options?: {
        replace?: boolean;
        transitionType?: TransitionType;
    }
) => {
    const { navigate, isTransitioning } = useViewTransitions();

    const handleClick = useCallback(
        async (event: React.MouseEvent<HTMLAnchorElement>) => {
            event.preventDefault();
            if (isTransitioning) return;
            await navigate(to, { replace: options?.replace });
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
