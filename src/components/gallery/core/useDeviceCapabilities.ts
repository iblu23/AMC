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

// ── Module-level singleton ────────────────────────────────────────────────────
// This hook is called by DesktopGalleryModal, useMobileGestures, and useImagePreload
// simultaneously. Without a singleton, each instance would:
//   • probe supportsPassive on every mount (DOM listener create/remove)
//   • install 3 MediaQueryList listeners → 9 total per modal open
//   • cause one extra React render per instance (SSR→client state flip)
// The singleton reduces this to: 1 probe (page lifetime) + 3 MQL listeners total.

// supportsPassive: probed once per page load, never re-probed.
let _supportsPassive: boolean | null = null;
function getSupportsPassive(): boolean {
    if (_supportsPassive !== null) return _supportsPassive;
    if (typeof window === 'undefined') return false;
    _supportsPassive = false;
    try {
        const opts = Object.defineProperty({}, 'passive', {
            get() { _supportsPassive = true; return true; },
        });
        const noop = (() => {}) as EventListener;
        window.addEventListener('test', noop, opts as AddEventListenerOptions);
        window.removeEventListener('test', noop, opts as EventListenerOptions);
    } catch { /* not supported */ }
    return _supportsPassive!;
}

// Shared MQL state — all hook instances read from one set of 3 listeners.
type CapsCore = Omit<DeviceCapabilities, 'supportsPassive'>;
type CapsListener = (caps: CapsCore) => void;

const _capsListeners = new Set<CapsListener>();
let _capsCache: CapsCore | null = null;

function _readCaps(): CapsCore {
    if (typeof window === 'undefined') {
        return { isTouchDevice: false, cannotHover: false, isMobile: false, prefersReducedMotion: false };
    }
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
    const cannotHover = window.matchMedia('(hover: none)').matches;
    return {
        isTouchDevice,
        cannotHover,
        isMobile: isTouchDevice && cannotHover,
        prefersReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    };
}

function _ensureSingleton(): void {
    if (_capsCache !== null) return;
    _capsCache = _readCaps();
    if (typeof window === 'undefined') return;
    const update = () => {
        _capsCache = _readCaps();
        _capsListeners.forEach((fn) => fn(_capsCache!));
    };
    window.matchMedia('(pointer: coarse)').addEventListener('change', update);
    window.matchMedia('(hover: none)').addEventListener('change', update);
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', update);
    // Singleton listeners intentionally live for the page lifetime.
}
// ─────────────────────────────────────────────────────────────────────────────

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
    // Synchronous client-side init from singleton cache — no hydration re-render.
    const [caps, setCaps] = useState<CapsCore>(() => {
        if (typeof window === 'undefined') {
            return { isTouchDevice: false, cannotHover: false, isMobile: false, prefersReducedMotion: false };
        }
        _ensureSingleton();
        return _capsCache!;
    });

    useEffect(() => {
        _ensureSingleton();
        const listener: CapsListener = (newCaps) => setCaps(newCaps);
        _capsListeners.add(listener);
        return () => { _capsListeners.delete(listener); };
    }, []); // subscribe once — singleton fires updates to all instances

    return { ...caps, supportsPassive: getSupportsPassive() };
};
