import { useState, useEffect } from 'react';
import {
    prefersReducedMotion,
    isMobile as isMobileDevice,
    BREAKPOINTS,
    MOBILE_BREAKPOINT,
    TABLET_BREAKPOINT,
    WIDE_BREAKPOINT,
} from '../utils/browserDetection';

// Re-export so consumers can import from one place
export { BREAKPOINTS, MOBILE_BREAKPOINT, TABLET_BREAKPOINT, WIDE_BREAKPOINT };

/**
 * Hook to detect user's reduced motion preference
 * Returns true if user prefers reduced motion
 */
export const useReducedMotion = (): boolean => {
    // Keep the initial value stable across SSR and the very first client render.
    // We update it in `useEffect` after hydration to avoid markup mismatches.
    const [reduced, setReduced] = useState(false);

    useEffect(() => {
        setReduced(prefersReducedMotion());
        const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

        const handleChange = (event: MediaQueryListEvent) => {
            setReduced(event.matches);
        };

        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
    }, []);

    return reduced;
};

/**
 * Hook to detect if device is mobile based on viewport and touch capability.
 * Uses the centralized isMobile() from browserDetection (UA + viewport + touch).
 * Reacts to resize and orientation changes.
 */
export const useIsMobile = (): boolean => {
    const [isMobile, setIsMobile] = useState(() => {
        if (typeof window === 'undefined') return false;
        return isMobileDevice();
    });

    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(isMobileDevice());
        };

        window.addEventListener('resize', checkMobile, { passive: true });
        window.addEventListener('orientationchange', checkMobile, { passive: true });
        return () => {
            window.removeEventListener('resize', checkMobile);
            window.removeEventListener('orientationchange', checkMobile);
        };
    }, []);

    return isMobile;
};

/**
 * Hook that returns the current viewport width and reactive breakpoint helpers.
 * Uses the shared BREAKPOINTS constants for consistency with CSS media queries.
 */
export const useBreakpoint = () => {
    const [width, setWidth] = useState<number>(BREAKPOINTS.LG);

    useEffect(() => {
        const handleResize = () => setWidth(window.innerWidth);
        handleResize();
        window.addEventListener('resize', handleResize, { passive: true });
        window.addEventListener('orientationchange', handleResize, { passive: true });
        return () => {
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('orientationchange', handleResize);
        };
    }, []);

    return {
        width,
        isSm: width < BREAKPOINTS.SM, // < 640
        isMd: width < BREAKPOINTS.MD, // < 768
        isLg: width < BREAKPOINTS.LG, // < 1024
        isXl: width < BREAKPOINTS.XL, // < 1280
        isDesktop: width >= BREAKPOINTS.LG,
    };
};

/**
 * Hook to detect low-power mode or battery saver
 * Falls back to false if not supported
 */
export const useLowPowerMode = (): boolean => {
    const [isLowPower, setIsLowPower] = useState(false);

    useEffect(() => {
        if (typeof navigator === 'undefined' || !('getBattery' in navigator)) {
            return;
        }

        const checkBattery = async () => {
            try {
                const battery = await (navigator as any).getBattery();
                const updateStatus = () => {
                    // Consider low power if battery < 20% or charging is false and level < 30%
                    setIsLowPower(
                        battery.level < 0.2 || (!battery.charging && battery.level < 0.3)
                    );
                };

                updateStatus();
                battery.addEventListener('levelchange', updateStatus);
                battery.addEventListener('chargingchange', updateStatus);

                return () => {
                    battery.removeEventListener('levelchange', updateStatus);
                    battery.removeEventListener('chargingchange', updateStatus);
                };
            } catch {
                // Battery API not available
                return undefined;
            }
        };

        checkBattery();
    }, []);

    return isLowPower;
};

/**
 * Combined hook for performance-aware rendering decisions
 */
export const usePerformanceMode = () => {
    const prefersReducedMotion = useReducedMotion();
    const isMobile = useIsMobile();
    const isLowPower = useLowPowerMode();

    // Determine animation complexity level
    const animationLevel: 'full' | 'reduced' | 'minimal' =
        prefersReducedMotion || isLowPower ? 'minimal' : isMobile ? 'reduced' : 'full';

    return {
        prefersReducedMotion,
        isMobile,
        isLowPower,
        animationLevel,
        // Helper flags
        shouldReduceAnimations: animationLevel !== 'full',
        shouldDisable3D: prefersReducedMotion || isLowPower,
        shouldUseSimpleEffects: isMobile || isLowPower,
        // Mobile capable of premium animation (not constrained by battery/a11y)
        isMobilePremium: isMobile && !isLowPower && !prefersReducedMotion,
    };
};

export default useReducedMotion;
