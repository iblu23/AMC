import { useState, useEffect, useCallback, useMemo } from 'react';
import {
    BREAKPOINTS,
    MOBILE_BREAKPOINT,
    TABLET_BREAKPOINT,
    WIDE_BREAKPOINT,
    isIOS,
    isSafari,
} from '../utils/browserDetection';

export { BREAKPOINTS, MOBILE_BREAKPOINT, TABLET_BREAKPOINT, WIDE_BREAKPOINT };

type DeviceType = 'mobile' | 'tablet' | 'desktop' | 'wide';
type Orientation = 'portrait' | 'landscape';

interface ResponsiveState {
    /** Current viewport width */
    width: number;
    /** Current viewport height */
    height: number;
    /** Current device type classification */
    deviceType: DeviceType;
    /** Current orientation */
    orientation: Orientation;
    /** Whether the device has a coarse pointer (touch) */
    isTouchDevice: boolean;
    /** Whether the device supports hover */
    hasHover: boolean;
    /** True when width < 640px */
    isMobileSmall: boolean;
    /** True when width < 768px */
    isMobile: boolean;
    /** True when width >= 768px and < 1024px */
    isTablet: boolean;
    /** True when width >= 1024px and < 1280px (iPad Pro, small laptop) */
    isTabletLarge: boolean;
    /** True when width >= 1024px */
    isDesktop: boolean;
    /** True when width >= 1536px */
    isWide: boolean;
    /** True when width >= 2560px */
    is4K: boolean;
    /** Whether this appears to be an iPad */
    isIPad: boolean;
    /** Whether iOS Safari */
    isIOSSafari: boolean;
    /** Dynamic viewport height that accounts for mobile browsers */
    dvh: number;
    /** Pixel ratio — important for image optimization */
    pixelRatio: number;
}

const getDeviceType = (width: number): DeviceType => {
    if (width < MOBILE_BREAKPOINT) return 'mobile';
    if (width < TABLET_BREAKPOINT) return 'tablet';
    if (width < WIDE_BREAKPOINT) return 'desktop';
    return 'wide';
};

const getOrientation = (): Orientation => {
    if (typeof window === 'undefined') return 'portrait';
    return window.innerWidth >= window.innerHeight ? 'landscape' : 'portrait';
};

const isTouchCapable = (): boolean => {
    if (typeof window === 'undefined') return false;
    return (
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.matchMedia('(pointer: coarse)').matches
    );
};

const hasHoverCapability = (): boolean => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(hover: hover)').matches;
};

const isIPadDevice = (): boolean => {
    if (typeof window === 'undefined') return false;
    return (
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
        /iPad/.test(navigator.userAgent)
    );
};

/**
 * Comprehensive responsive design hook.
 * Provides reactive breakpoint state, device detection, orientation,
 * touch capability, and viewport dimensions for responsive rendering decisions.
 *
 * Uses ResizeObserver on documentElement for accurate viewport tracking
 * and orientation change events for mobile device rotation.
 */
export const useResponsive = (): ResponsiveState => {
    const [state, setState] = useState<ResponsiveState>(() => {
        if (typeof window === 'undefined') {
            return {
                width: BREAKPOINTS.LG,
                height: 768,
                deviceType: 'desktop',
                orientation: 'landscape',
                isTouchDevice: false,
                hasHover: true,
                isMobileSmall: false,
                isMobile: false,
                isTablet: false,
                isTabletLarge: false,
                isDesktop: true,
                isWide: false,
                is4K: false,
                isIPad: false,
                isIOSSafari: false,
                dvh: 768,
                pixelRatio: 1,
            };
        }

        const w = window.innerWidth;
        const h = window.innerHeight;
        return {
            width: w,
            height: h,
            deviceType: getDeviceType(w),
            orientation: getOrientation(),
            isTouchDevice: isTouchCapable(),
            hasHover: hasHoverCapability(),
            isMobileSmall: w < BREAKPOINTS.SM,
            isMobile: w < MOBILE_BREAKPOINT,
            isTablet: w >= MOBILE_BREAKPOINT && w < TABLET_BREAKPOINT,
            isTabletLarge: w >= TABLET_BREAKPOINT && w < BREAKPOINTS.XL,
            isDesktop: w >= TABLET_BREAKPOINT,
            isWide: w >= WIDE_BREAKPOINT,
            is4K: w >= 2560,
            isIPad: isIPadDevice(),
            isIOSSafari: isIOS() && isSafari(),
            dvh: h,
            pixelRatio: window.devicePixelRatio || 1,
        };
    });

    const updateState = useCallback(() => {
        const w = window.innerWidth;
        const h = window.innerHeight;

        setState((prev) => {
            const newDeviceType = getDeviceType(w);
            const newOrientation = getOrientation();

            // Skip update if nothing meaningful changed
            if (prev.width === w && prev.height === h && prev.orientation === newOrientation) {
                return prev;
            }

            return {
                width: w,
                height: h,
                deviceType: newDeviceType,
                orientation: newOrientation,
                isTouchDevice: isTouchCapable(),
                hasHover: hasHoverCapability(),
                isMobileSmall: w < BREAKPOINTS.SM,
                isMobile: w < MOBILE_BREAKPOINT,
                isTablet: w >= MOBILE_BREAKPOINT && w < TABLET_BREAKPOINT,
                isTabletLarge: w >= TABLET_BREAKPOINT && w < BREAKPOINTS.XL,
                isDesktop: w >= TABLET_BREAKPOINT,
                isWide: w >= WIDE_BREAKPOINT,
                is4K: w >= 2560,
                isIPad: isIPadDevice(),
                isIOSSafari: isIOS() && isSafari(),
                dvh: h,
                pixelRatio: window.devicePixelRatio || 1,
            };
        });
    }, []);

    useEffect(() => {
        updateState();

        window.addEventListener('resize', updateState, { passive: true });
        window.addEventListener('orientationchange', updateState, { passive: true });

        // Use visualViewport for more accurate mobile measurements
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', updateState, { passive: true });
        }

        return () => {
            window.removeEventListener('resize', updateState);
            window.removeEventListener('orientationchange', updateState);
            if (window.visualViewport) {
                window.visualViewport.removeEventListener('resize', updateState);
            }
        };
    }, [updateState]);

    return state;
};

/**
 * Returns responsive image sizes attribute based on current breakpoint context.
 * Helps generate optimal `sizes` for <picture>/<img> srcset.
 */
export const useResponsiveImageSizes = (
    options: {
        /** How many columns the image spans at each breakpoint */
        mobileCols?: number;
        tabletCols?: number;
        desktopCols?: number;
        /** Maximum absolute width */
        maxWidth?: number;
    } = {}
): string => {
    const { mobileCols = 1, tabletCols = 2, desktopCols = 3, maxWidth = 1600 } = options;

    return useMemo(() => {
        const mobileSize = Math.round(100 / mobileCols);
        const tabletSize = Math.round(100 / tabletCols);
        const desktopSize = Math.round(100 / desktopCols);

        return [
            `(max-width: 639px) ${mobileSize}vw`,
            `(max-width: 1023px) ${tabletSize}vw`,
            `(max-width: ${maxWidth}px) ${desktopSize}vw`,
            `${Math.round(maxWidth / desktopCols)}px`,
        ].join(', ');
    }, [mobileCols, tabletCols, desktopCols, maxWidth]);
};

export default useResponsive;
