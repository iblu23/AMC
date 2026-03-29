// ===========================================
// Browser Detection Utilities
// Optimized for cross-browser compatibility
// ===========================================

// ===========================================
// Shared Breakpoint Constants (single source of truth)
// Matches Tailwind defaults: sm=640, md=768, lg=1024, xl=1280
// ===========================================
export const BREAKPOINTS = {
    SM: 640,
    MD: 768,
    LG: 1024,
    XL: 1280,
    XXL: 1536,
} as const;

/** Viewport width below which the app treats the device as "mobile" */
export const MOBILE_BREAKPOINT = BREAKPOINTS.MD; // 768px

/** Viewport width for tablet devices */
export const TABLET_BREAKPOINT = BREAKPOINTS.LG; // 1024px

/** Viewport width for large desktop/4K displays */
export const WIDE_BREAKPOINT = BREAKPOINTS.XXL; // 1536px

// Safari Detection
export const isSafari = (): boolean => {
    if (typeof window === 'undefined') return false;
    const ua = window.navigator.userAgent;
    return /^((?!chrome|android).)*safari/i.test(ua);
};

// iOS Detection (iPhone, iPad, iPod)
export const isIOS = (): boolean => {
    if (typeof window === 'undefined') return false;
    return (
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    );
};

// Firefox Detection
export const isFirefox = (): boolean => {
    if (typeof window === 'undefined') return false;
    return /Firefox/i.test(navigator.userAgent);
};

// Brave Browser Detection
// Brave has a special navigator.brave object
export const isBrave = async (): Promise<boolean> => {
    if (typeof window === 'undefined') return false;
    try {
        const nav = navigator as any;
        if (nav.brave && typeof nav.brave.isBrave === 'function') {
            return await nav.brave.isBrave();
        }
        return false;
    } catch {
        return false;
    }
};

// Synchronous Brave detection (less reliable but faster)
export const isBraveSync = (): boolean => {
    if (typeof window === 'undefined') return false;

    const nav = navigator as any;
    return nav.brave !== undefined;
};

// Chrome/Chromium Detection (includes Chrome, Brave, Edge Chromium, Opera)
export const isChromium = (): boolean => {
    if (typeof window === 'undefined') return false;
    const ua = navigator.userAgent;
    // Check for chrome in user agent but exclude Edge (old) and Safari
    return /Chrome/i.test(ua) && !/Edge\/|Edg\//.test(ua.split('Chrome')[0]);
};

// Google Chrome specifically (not Brave, Edge, or Opera)
export const isChrome = (): boolean => {
    if (typeof window === 'undefined') return false;
    const ua = navigator.userAgent;
    // Check for Chrome but exclude Brave, Edge, and Opera
    const isChromeBased = /Chrome\/\d+/i.test(ua);
    const isBraveUA = /Brave/i.test(ua) || isBraveSync();
    const isEdge = /Edg\//i.test(ua);
    const isOpera = /OPR\//i.test(ua);
    return isChromeBased && !isBraveUA && !isEdge && !isOpera && !isSafari();
};

// Microsoft Edge Detection (Chromium-based)
export const isEdge = (): boolean => {
    if (typeof window === 'undefined') return false;
    return /Edg\//i.test(navigator.userAgent);
};

// Opera Detection
export const isOpera = (): boolean => {
    if (typeof window === 'undefined') return false;
    return /OPR\//i.test(navigator.userAgent) || /Opera/i.test(navigator.userAgent);
};

// Vivaldi Detection
// Vivaldi includes "Vivaldi/" in its user agent string
export const isVivaldi = (): boolean => {
    if (typeof window === 'undefined') return false;
    return /Vivaldi/i.test(navigator.userAgent);
};

// Samsung Internet Detection
export const isSamsungInternet = (): boolean => {
    if (typeof window === 'undefined') return false;
    return /SamsungBrowser/i.test(navigator.userAgent);
};

// Arc Browser Detection (Chromium-based, identifies via Chrome/ + Arc in UA)
export const isArc = (): boolean => {
    if (typeof window === 'undefined') return false;
    // Arc doesn't always clearly identify itself in UA,
    // but its CSS engine identifier can be detected
    return /Arc/i.test(navigator.userAgent);
};

// Mobile Device Detection
// Combines UA sniffing + viewport width + touch capability for consistent results
export const isMobile = (): boolean => {
    if (typeof window === 'undefined') return false;
    const uaMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
    );
    const narrowViewport = window.innerWidth < MOBILE_BREAKPOINT;
    const touchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    // Mobile = UA says mobile, OR narrow viewport on a touch device
    return uaMobile || (narrowViewport && touchDevice);
};

// Android Detection
export const isAndroid = (): boolean => {
    if (typeof window === 'undefined') return false;
    return /Android/i.test(navigator.userAgent);
};

// Tablet Detection (iPad, Android tablets, etc.)
export const isTablet = (): boolean => {
    if (typeof window === 'undefined') return false;
    const ua = navigator.userAgent;
    // iPad detection
    const isIPad =
        /iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    // Android tablets (excluding phones)
    const isAndroidTablet = /Android/i.test(ua) && !/Mobile/i.test(ua);
    // Windows tablets
    const isWindowsTablet = /Tablet|iPad|PlayBook|Nook|Kindle|Silk|Axiom|Xoom|Blazer|Oppo/i.test(
        ua
    );
    // Check viewport width for tablets (1024px+ typically indicates tablet)
    const tabletViewport = window.innerWidth >= TABLET_BREAKPOINT;

    return isIPad || isAndroidTablet || isWindowsTablet || (tabletViewport && isTouchDevice());
};

// iPad Specific Detection
export const isIPad = (): boolean => {
    if (typeof window === 'undefined') return false;
    const ua = navigator.userAgent;
    const nav = navigator as Navigator & { standalone?: boolean };
    return (
        /iPad/i.test(ua) ||
        (navigator.platform === 'MacIntel' &&
            navigator.maxTouchPoints > 1 &&
            typeof nav.standalone !== 'undefined')
    );
};

// Touch Device Detection
export const isTouchDevice = (): boolean => {
    if (typeof window === 'undefined') return false;
    return (
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        (navigator as any).msMaxTouchPoints > 0
    );
};

// ===========================================
// CSS Feature Support Detection
// ===========================================

// Backdrop Filter Support
export const supportsBackdropFilter = (): boolean => {
    if (typeof window === 'undefined') return false;
    return (
        CSS.supports('backdrop-filter', 'blur(10px)') ||
        CSS.supports('-webkit-backdrop-filter', 'blur(10px)')
    );
};

// CSS Grid Support
export const supportsGrid = (): boolean => {
    if (typeof window === 'undefined') return false;
    return CSS.supports('display', 'grid');
};

// CSS Flexbox Gap Support
export const supportsFlexGap = (): boolean => {
    if (typeof window === 'undefined') return false;
    return CSS.supports('gap', '1px');
};

// CSS Container Queries Support
export const supportsContainerQueries = (): boolean => {
    if (typeof window === 'undefined') return false;
    return CSS.supports('container-type', 'inline-size');
};

// CSS :has() Selector Support
export const supportsHasSelector = (): boolean => {
    if (typeof window === 'undefined') return false;
    try {
        return CSS.supports('selector(:has(*))');
    } catch {
        return false;
    }
};

// CSS @property Support (for CSS Houdini)
export const supportsCSSProperty = (): boolean => {
    if (typeof window === 'undefined') return false;
    return typeof CSS !== 'undefined' && 'registerProperty' in CSS;
};

// CSS aspect-ratio Support
export const supportsAspectRatio = (): boolean => {
    if (typeof window === 'undefined') return false;
    return CSS.supports('aspect-ratio', '1 / 1');
};

// CSS color-mix Support
export const supportsColorMix = (): boolean => {
    if (typeof window === 'undefined') return false;
    return CSS.supports('color', 'color-mix(in srgb, red, blue)');
};

// ===========================================
// Media/Format Support Detection
// ===========================================

// WebP Image Support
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

// AVIF Image Support
export const supportsAVIF = (): Promise<boolean> => {
    return new Promise((resolve) => {
        if (typeof window === 'undefined') {
            resolve(false);
            return;
        }
        const img = new Image();
        img.onload = () => resolve(img.width === 1);
        img.onerror = () => resolve(false);
        img.src =
            'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAABcAAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAMAAAAABNjb2xybmNseAACAAIABoAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAAB9tZGF0EgAKBzgADlAgIGkyCR/wAABAAACvcA==';
    });
};

// ===========================================
// Viewport & Display Utilities
// ===========================================

// Get Viewport Height (accounts for mobile browser chrome)
export const getViewportHeight = (): number => {
    if (typeof window === 'undefined') return 0;
    return window.visualViewport?.height || window.innerHeight;
};

// Get Viewport Width
export const getViewportWidth = (): number => {
    if (typeof window === 'undefined') return 0;
    return window.visualViewport?.width || window.innerWidth;
};

// Check if device has high DPI display
export const isHighDPI = (): boolean => {
    if (typeof window === 'undefined') return false;
    return window.devicePixelRatio > 1;
};

// Check if device is in dark mode
export const prefersDarkMode = (): boolean => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

// ===========================================
// Accessibility Preferences
// ===========================================

// Reduced Motion Preference
export const prefersReducedMotion = (): boolean => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

// High Contrast Preference
export const prefersHighContrast = (): boolean => {
    if (typeof window === 'undefined') return false;
    return (
        window.matchMedia('(prefers-contrast: more)').matches ||
        window.matchMedia('(-ms-high-contrast: active)').matches
    );
};

// Reduced Transparency Preference
export const prefersReducedTransparency = (): boolean => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-transparency: reduce)').matches;
};

// ===========================================
// Browser Info Object
// ===========================================

export interface BrowserInfo {
    isMobile: boolean;
    isTablet: boolean;
    isIPad: boolean;
    isTouchDevice: boolean;
    isIOS: boolean;
    isAndroid: boolean;
    isSafari: boolean;
    isFirefox: boolean;
    isChrome: boolean;
    isChromium: boolean;
    isEdge: boolean;
    isOpera: boolean;
    isBrave: boolean;
    isVivaldi: boolean;
    isSamsungInternet: boolean;
    supportsBackdropFilter: boolean;
    supportsGrid: boolean;
    supportsFlexGap: boolean;
    prefersReducedMotion: boolean;
    prefersDarkMode: boolean;
    isHighDPI: boolean;
}

export type BrowserEngine = 'blink' | 'webkit' | 'gecko' | 'unknown';

export interface GlassEffectCaps {
    engine: BrowserEngine;
    maxBackdropBlurPx: number;
    maxNestedBackdropLayers: number;
    usePseudoLayerFallback: boolean;
    allowBackdropFilters: boolean;
}

// Get comprehensive browser info synchronously
export const getBrowserInfo = (): BrowserInfo => {
    return {
        isMobile: isMobile(),
        isTablet: isTablet(),
        isIPad: isIPad(),
        isTouchDevice: isTouchDevice(),
        isIOS: isIOS(),
        isAndroid: isAndroid(),
        isSafari: isSafari(),
        isFirefox: isFirefox(),
        isChrome: isChrome(),
        isChromium: isChromium(),
        isEdge: isEdge(),
        isOpera: isOpera(),
        isBrave: isBraveSync(),
        isVivaldi: isVivaldi(),
        isSamsungInternet: isSamsungInternet(),
        supportsBackdropFilter: supportsBackdropFilter(),
        supportsGrid: supportsGrid(),
        supportsFlexGap: supportsFlexGap(),
        prefersReducedMotion: prefersReducedMotion(),
        prefersDarkMode: prefersDarkMode(),
        isHighDPI: isHighDPI(),
    };
};

export const detectBrowserEngine = (): BrowserEngine => {
    if (typeof window === 'undefined') return 'unknown';

    if (isFirefox()) return 'gecko';
    if (isSafari() || isIOS()) return 'webkit';
    if (
        isChromium() ||
        isChrome() ||
        isEdge() ||
        isOpera() ||
        isBraveSync() ||
        isVivaldi() ||
        isSamsungInternet() ||
        isArc()
    ) {
        return 'blink';
    }

    return 'unknown';
};

export const getGlassEffectCaps = (): GlassEffectCaps => {
    const engine = detectBrowserEngine();

    switch (engine) {
        case 'gecko':
            return {
                engine,
                maxBackdropBlurPx: 8,
                maxNestedBackdropLayers: 1,
                usePseudoLayerFallback: true,
                allowBackdropFilters: supportsBackdropFilter(),
            };
        case 'webkit':
            return {
                engine,
                maxBackdropBlurPx: 12,
                maxNestedBackdropLayers: 2,
                usePseudoLayerFallback: true,
                allowBackdropFilters: supportsBackdropFilter(),
            };
        case 'blink':
            return {
                engine,
                maxBackdropBlurPx: 24,
                maxNestedBackdropLayers: 4,
                usePseudoLayerFallback: false,
                allowBackdropFilters: supportsBackdropFilter(),
            };
        default:
            return {
                engine,
                maxBackdropBlurPx: 10,
                maxNestedBackdropLayers: 2,
                usePseudoLayerFallback: true,
                allowBackdropFilters: supportsBackdropFilter(),
            };
    }
};

// Get browser name as string
export const getBrowserName = (): string => {
    if (typeof window === 'undefined') return 'unknown';

    if (isVivaldi()) return 'Vivaldi';
    if (isBraveSync()) return 'Brave';
    if (isEdge()) return 'Edge';
    if (isOpera()) return 'Opera';
    if (isSamsungInternet()) return 'Samsung Internet';
    if (isArc()) return 'Arc';
    if (isFirefox()) return 'Firefox';
    if (isSafari()) return 'Safari';
    if (isChrome()) return 'Chrome';
    if (isChromium()) return 'Chromium';

    return 'unknown';
};
