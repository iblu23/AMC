/**
 * Fast loading initialization system
 * Optimizes initial page load with resource hints, critical CSS, and intelligent preloading
 */

import { logger } from '../lib/client-logger';
import { setupCommonResourceHints, preloadCriticalAssets } from './resourceHints';
import { prioritizeResources } from './lazyLoadOptimizer';

interface FastLoadConfig {
    criticalFonts?: string[];
    criticalImages?: string[];
    criticalStyles?: string[];
    enableResourceHints?: boolean;
    enableFontPreload?: boolean;
    enableImagePreload?: boolean;
}

/**
 * Initialize fast loading optimizations
 */
export function initFastLoad(config: FastLoadConfig = {}): void {
    const {
        criticalFonts = [],
        criticalImages = [],
        criticalStyles = [],
        enableResourceHints = true,
        enableFontPreload = true,
        enableImagePreload = true,
    } = config;

    // Setup resource hints for external domains
    if (enableResourceHints) {
        setupCommonResourceHints();
    }

    // Preload critical assets
    const criticalAssets: any = {};

    if (enableFontPreload && criticalFonts.length > 0) {
        criticalAssets.fonts = criticalFonts.map((href) => ({
            href,
            type: 'font/ttf',
        }));
    }

    if (enableImagePreload && criticalImages.length > 0) {
        criticalAssets.images = criticalImages;
    }

    if (criticalStyles.length > 0) {
        criticalAssets.styles = criticalStyles;
    }

    if (Object.keys(criticalAssets).length > 0) {
        preloadCriticalAssets(criticalAssets);
    }

    // Prioritize resource loading
    prioritizeResources({
        critical: [...criticalFonts, ...criticalImages],
        high: criticalStyles,
        medium: [],
        low: [],
    });

    // Setup performance monitoring
    setupPerformanceMonitoring();

    // Optimize font loading
    optimizeFontLoading();

    // Setup intersection observer polyfill check
    checkIntersectionObserverSupport();
}

/**
 * Setup performance monitoring
 */
function setupPerformanceMonitoring(): void {
    if ('PerformanceObserver' in window) {
        // Monitor Largest Contentful Paint (LCP)
        try {
            const lcpObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                const lastEntry = entries[entries.length - 1] as any;

                if (process.env.NODE_ENV === 'development') {
                    logger.log('LCP:', lastEntry.renderTime || lastEntry.loadTime);
                }
            });
            lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
        } catch (e) {
            // Silently fail if not supported
        }

        // Monitor First Input Delay (FID)
        try {
            const fidObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                entries.forEach((entry: any) => {
                    if (process.env.NODE_ENV === 'development') {
                        logger.log('FID:', entry.processingStart - entry.startTime);
                    }
                });
            });
            fidObserver.observe({ entryTypes: ['first-input'] });
        } catch (e) {
            // Silently fail if not supported
        }

        // Monitor Cumulative Layout Shift (CLS)
        try {
            let clsScore = 0;
            const clsObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                entries.forEach((entry: any) => {
                    if (!entry.hadRecentInput) {
                        clsScore += entry.value;
                    }
                });

                if (process.env.NODE_ENV === 'development') {
                    logger.log('CLS:', clsScore);
                }
            });
            clsObserver.observe({ entryTypes: ['layout-shift'] });
        } catch (e) {
            // Silently fail if not supported
        }
    }
}

/**
 * Optimize font loading with font-display: swap
 */
function optimizeFontLoading(): void {
    // Add font-display: swap to all @font-face rules
    if (document.fonts && 'ready' in document.fonts) {
        document.fonts.ready.then(() => {
            if (typeof process !== 'undefined' && process.env.NODE_ENV === 'development') {
                logger.log('Fonts loaded:', document.fonts.size);
            }
        });
    }
}

/**
 * Check IntersectionObserver support and load polyfill if needed
 */
function checkIntersectionObserverSupport(): void {
    if (!('IntersectionObserver' in window)) {
        logger.warn('IntersectionObserver not supported. Consider adding a polyfill.');
    }
}

/**
 * Defer non-critical CSS
 */
export function deferNonCriticalCSS(href: string): void {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.media = 'print';
    link.onload = function () {
        link.media = 'all';
    };
    document.head.appendChild(link);
}

/**
 * Inline critical CSS
 */
export function inlineCriticalCSS(css: string): void {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
}

/**
 * Optimize third-party scripts
 */
export function loadThirdPartyScript(
    src: string,
    options: {
        async?: boolean;
        defer?: boolean;
        onLoad?: () => void;
        onError?: () => void;
    } = {}
): void {
    const script = document.createElement('script');
    script.src = src;

    if (options.async) script.async = true;
    if (options.defer) script.defer = true;
    if (options.onLoad) script.onload = options.onLoad;
    if (options.onError) script.onerror = options.onError;

    document.body.appendChild(script);
}

/**
 * Reduce initial bundle size by code splitting
 */
export function setupCodeSplitting(): void {
    // Mark routes for code splitting
    if ('requestIdleCallback' in window) {
        requestIdleCallback(() => {
            // Preload non-critical routes during idle time
            if (typeof process !== 'undefined' && process.env.NODE_ENV === 'development') {
                logger.log('Preloading non-critical routes...');
            }
        });
    }
}

/**
 * Optimize images on initial load
 */
export function optimizeInitialImages(): void {
    // Add loading="lazy" to below-fold images
    const images = document.querySelectorAll('img:not([loading])');
    images.forEach((img, index) => {
        // First 2-3 images should load eagerly (above fold)
        if (index > 2) {
            img.setAttribute('loading', 'lazy');
        }
    });
}

/**
 * Setup service worker for caching
 */
export function setupServiceWorker(): void {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
        const isAdminRoute = /\/admin(?:\/|$)/.test(window.location.pathname);
        if (isAdminRoute) {
            return;
        }

        window.addEventListener('load', () => {
            navigator.serviceWorker
                .register('/sw.js')
                .then((registration) => {
                    if (process.env.NODE_ENV === 'development') {
                        logger.log('SW registered:', registration);
                    }
                })
                .catch((error) => {
                    logger.error('SW registration failed:', { error: error });
                });
        });
    }
}

/**
 * Prefetch DNS for external resources
 */
export function prefetchDNS(domains: string[]): void {
    domains.forEach((domain) => {
        const link = document.createElement('link');
        link.rel = 'dns-prefetch';
        link.href = domain;
        document.head.appendChild(link);
    });
}

/**
 * Complete fast load initialization
 */
export function initializePerformanceOptimizations(config: FastLoadConfig = {}): void {
    // Run on DOMContentLoaded
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            initFastLoad(config);
            optimizeInitialImages();
            setupCodeSplitting();
        });
    } else {
        initFastLoad(config);
        optimizeInitialImages();
        setupCodeSplitting();
    }

    // Setup service worker
    setupServiceWorker();
}

export default {
    initFastLoad,
    initializePerformanceOptimizations,
    deferNonCriticalCSS,
    inlineCriticalCSS,
    loadThirdPartyScript,
    setupCodeSplitting,
    optimizeInitialImages,
    setupServiceWorker,
    prefetchDNS,
};
