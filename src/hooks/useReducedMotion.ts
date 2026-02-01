import { useState, useEffect } from 'react';

/**
 * Hook to detect user's reduced motion preference
 * Returns true if user prefers reduced motion
 */
export const useReducedMotion = (): boolean => {
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
        if (typeof window === 'undefined') return false;
        const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        return mediaQuery.matches;
    });

    useEffect(() => {
        const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

        const handleChange = (event: MediaQueryListEvent) => {
            setPrefersReducedMotion(event.matches);
        };

        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
    }, []);

    return prefersReducedMotion;
};

/**
 * Hook to detect if device is mobile based on viewport and touch capability
 */
export const useIsMobile = (): boolean => {
    const [isMobile, setIsMobile] = useState(() => {
        if (typeof window === 'undefined') return false;
        return window.innerWidth < 768 || 'ontouchstart' in window;
    });

    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768 || 'ontouchstart' in window);
        };

        window.addEventListener('resize', checkMobile, { passive: true });
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    return isMobile;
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
    };
};

export default useReducedMotion;
