/**
 * Browser detection utilities for cross-browser compatibility
 */

export const isSafari = (): boolean => {
    if (typeof window === 'undefined') return false;
    const ua = window.navigator.userAgent;
    return /^((?!chrome|android).)*safari/i.test(ua);
};

export const isIOS = (): boolean => {
    if (typeof window === 'undefined') return false;
    return (
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    );
};

export const isFirefox = (): boolean => {
    if (typeof window === 'undefined') return false;
    return /Firefox/i.test(navigator.userAgent);
};

export const isMobile = (): boolean => {
    if (typeof window === 'undefined') return false;
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
    );
};

export const supportsBackdropFilter = (): boolean => {
    if (typeof window === 'undefined') return false;
    return (
        CSS.supports('backdrop-filter', 'blur(10px)') ||
        CSS.supports('-webkit-backdrop-filter', 'blur(10px)')
    );
};

export const supportsWebP = (): Promise<boolean> => {
    return new Promise((resolve) => {
        if (typeof window === 'undefined') {
            resolve(false);
            return;
        }
        const img = new Image();
        img.onload = () => resolve(img.width === 1);
        img.onerror = () => resolve(false);
        img.src =
            'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=';
    });
};

export const getViewportHeight = (): number => {
    if (typeof window === 'undefined') return 0;
    // Fix for iOS Safari viewport height
    return window.visualViewport?.height || window.innerHeight;
};

export const prefersReducedMotion = (): boolean => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};
