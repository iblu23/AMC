/**
 * Gallery Modal - Device Capability Detection Hook
 *
 * Feature-based device detection using CSS media queries.
 * NO user-agent sniffing. Uses pointer and hover capabilities only.
 *
 * System 10: Core Web Vitals & Performance (SSR-safe, zero runtime cost)
 * System 17: Accessibility (respects prefers-reduced-motion)
 */

import { useState, useEffect } from 'react';

export interface DeviceCapabilities {
    /** Primary input is touch (pointer: coarse) */
    isTouchDevice: boolean;

    /** Device cannot hover (hover: none) */
    cannotHover: boolean;

    /** Combined: touch-first device (coarse pointer + no hover) */
    isMobile: boolean;

    /** User prefers reduced motion */
    prefersReducedMotion: boolean;

    /** Supports passive event listeners (performance optimization) */
    supportsPassive: boolean;
}

/**
 * Detect device capabilities using feature detection.
 *
 * @returns Device capability flags for conditional gesture behavior
 *
 * @example
 * ```tsx
 * const { isMobile, isTouchDevice } = useDeviceCapabilities();
 *
 * // Only enable mobile gestures on touch devices
 * const enableSwipeToClose = isMobile;
 * ```
 */
export const useDeviceCapabilities = (): DeviceCapabilities => {
    const [capabilities, setCapabilities] = useState<DeviceCapabilities>({
        isTouchDevice: false,
        cannotHover: false,
        isMobile: false,
        prefersReducedMotion: false,
        supportsPassive: false,
    });

    useEffect(() => {
        // SSR safety
        if (typeof window === 'undefined') return;

        // Detect touch capability (pointer: coarse)
        const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;

        // Detect hover capability (hover: none)
        const cannotHover = window.matchMedia('(hover: none)').matches;

        // Mobile = touch-first device without hover
        const isMobile = isTouchDevice && cannotHover;

        // Reduced motion preference
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        // Passive listener support detection
        let supportsPassive = false;
        const noopListener = (() => {}) as EventListener;
        try {
            const opts = Object.defineProperty({}, 'passive', {
                get() {
                    supportsPassive = true;
                    return true;
                },
            });
            window.addEventListener('test', noopListener, opts as AddEventListenerOptions);
            window.removeEventListener('test', noopListener, opts as EventListenerOptions);
        } catch {
            supportsPassive = false;
        }

        setCapabilities({
            isTouchDevice,
            cannotHover,
            isMobile,
            prefersReducedMotion,
            supportsPassive,
        });

        // Optional: Listen for changes (rare but possible on hybrid devices)
        const pointerQuery = window.matchMedia('(pointer: coarse)');
        const hoverQuery = window.matchMedia('(hover: none)');
        const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

        const updateCapabilities = () => {
            const updatedTouch = pointerQuery.matches;
            const updatedHover = hoverQuery.matches;
            const updatedMotion = motionQuery.matches;

            setCapabilities((prev) => ({
                ...prev,
                isTouchDevice: updatedTouch,
                cannotHover: updatedHover,
                isMobile: updatedTouch && updatedHover,
                prefersReducedMotion: updatedMotion,
            }));
        };

        pointerQuery.addEventListener('change', updateCapabilities);
        hoverQuery.addEventListener('change', updateCapabilities);
        motionQuery.addEventListener('change', updateCapabilities);

        return () => {
            pointerQuery.removeEventListener('change', updateCapabilities);
            hoverQuery.removeEventListener('change', updateCapabilities);
            motionQuery.removeEventListener('change', updateCapabilities);
        };
    }, []);

    return capabilities;
};
