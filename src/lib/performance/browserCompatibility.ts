/**
 * Enhanced Browser Compatibility — §17
 *
 * Upgrades from "fallbacks" to **parallel rendering strategies**.
 * Each browser gets its optimal implementation while maintaining
 * identical visual outcomes.
 *
 * Uses the BrowserInfo from PerformanceContext to select the best
 * strategy per browser engine, rather than degrading to lowest common
 * denominator.
 */

import type { BrowserInfo } from '@/utils/browserDetection';
import type { CSSFeatures } from './PerformanceContext';

// ---------------------------------------------------------------------------
//  Types
// ---------------------------------------------------------------------------

export type BrowserEngine = 'blink' | 'webkit' | 'gecko' | 'unknown';

export type GlassmorphismStrategy =
    | 'backdrop-filter'
    | 'pseudo-layer'
    | 'svg-filter'
    | 'opacity-only';

export type AnimationStrategy = 'web-animations-api' | 'css-transitions' | 'raf-manual';

export type ScrollStrategy = 'scroll-timeline' | 'intersection-observer' | 'raf-scroll';

export interface BrowserRenderStrategy {
    /** Detected browser engine */
    engine: BrowserEngine;
    /** Specific browser name for logging */
    browserName: string;
    /** How to implement glassmorphism blur/transparency */
    glassmorphism: GlassmorphismStrategy;
    /** How to drive animations */
    animation: AnimationStrategy;
    /** How to track scroll-linked animations */
    scroll: ScrollStrategy;
    /** Whether to use will-change hints (some browsers penalize overuse) */
    willChangeHints: boolean;
    /** Whether to use CSS containment */
    cssContainment: boolean;
    /** Whether transform3d GPU promotion is reliable */
    gpu3DReliable: boolean;
    /** Recommended max box-shadow layers for this engine */
    maxBoxShadowLayers: number;
    /** Whether CSS backdrop-filter is performant (not just supported) */
    backdropFilterPerformant: boolean;
}

// ---------------------------------------------------------------------------
//  Engine detection
// ---------------------------------------------------------------------------

export function detectEngine(browser: BrowserInfo): BrowserEngine {
    // Blink: Chrome, Edge, Opera, Brave, Vivaldi, Samsung Internet
    if (
        browser.isChrome ||
        browser.isChromium ||
        browser.isEdge ||
        browser.isOpera ||
        browser.isBrave ||
        browser.isVivaldi ||
        browser.isSamsungInternet
    ) {
        return 'blink';
    }
    // WebKit: Safari, iOS browsers
    if (browser.isSafari || browser.isIOS) return 'webkit';
    // Gecko: Firefox
    if (browser.isFirefox) return 'gecko';
    return 'unknown';
}

function getBrowserName(browser: BrowserInfo): string {
    if (browser.isBrave) return 'Brave';
    if (browser.isEdge) return 'Edge';
    if (browser.isOpera) return 'Opera';
    if (browser.isVivaldi) return 'Vivaldi';
    if (browser.isSamsungInternet) return 'Samsung Internet';
    if (browser.isChrome) return 'Chrome';
    if (browser.isSafari) return 'Safari';
    if (browser.isFirefox) return 'Firefox';
    if (browser.isIOS) return 'iOS Browser';
    return 'Unknown';
}

// ---------------------------------------------------------------------------
//  Parallel rendering strategy resolution
// ---------------------------------------------------------------------------

/**
 * Resolves the optimal rendering strategy for the current browser,
 * ensuring identical visual outcomes through the best available path.
 */
export function resolveRenderStrategy(
    browser: BrowserInfo,
    css: CSSFeatures
): BrowserRenderStrategy {
    const engine = detectEngine(browser);
    const browserName = getBrowserName(browser);

    switch (engine) {
        case 'blink':
            return resolveBlinkStrategy(browserName, browser, css);
        case 'webkit':
            return resolveWebKitStrategy(browserName, browser, css);
        case 'gecko':
            return resolveGeckoStrategy(browserName, css);
        default:
            return resolveFallbackStrategy(browserName, css);
    }
}

// ---------------------------------------------------------------------------
//  Engine-specific strategies
// ---------------------------------------------------------------------------

function resolveBlinkStrategy(
    browserName: string,
    browser: BrowserInfo,
    css: CSSFeatures
): BrowserRenderStrategy {
    // Brave with shields may block certain CSS features
    const isBraveShielded = browser.isBrave;

    return {
        engine: 'blink',
        browserName,
        glassmorphism: css.backdropFilter ? 'backdrop-filter' : 'pseudo-layer',
        animation: 'web-animations-api',
        scroll: supportsScrollTimeline() ? 'scroll-timeline' : 'intersection-observer',
        willChangeHints: true,
        cssContainment: true,
        gpu3DReliable: true,
        maxBoxShadowLayers: 4,
        backdropFilterPerformant: !isBraveShielded && css.backdropFilter,
    };
}

function resolveWebKitStrategy(
    browserName: string,
    browser: BrowserInfo,
    css: CSSFeatures
): BrowserRenderStrategy {
    // Safari has performant backdrop-filter but quirks with will-change
    const isOlderIOS = browser.isIOS && !css.colorMix;

    return {
        engine: 'webkit',
        browserName,
        glassmorphism: css.backdropFilter ? 'backdrop-filter' : 'pseudo-layer',
        animation: 'css-transitions', // Safari's WAAPI has edge cases; CSS transitions are more reliable
        scroll: 'intersection-observer', // scroll-timeline not widely supported in Safari
        willChangeHints: false, // Safari penalizes will-change overuse
        cssContainment: !isOlderIOS,
        gpu3DReliable: !isOlderIOS,
        maxBoxShadowLayers: 3, // Safari struggles with many layered box-shadows
        backdropFilterPerformant: css.backdropFilter && !isOlderIOS,
    };
}

function resolveGeckoStrategy(browserName: string, css: CSSFeatures): BrowserRenderStrategy {
    return {
        engine: 'gecko',
        browserName,
        glassmorphism: css.backdropFilter ? 'backdrop-filter' : 'svg-filter', // Firefox has excellent SVG filter support
        animation: 'web-animations-api', // Firefox has solid WAAPI support
        scroll: 'intersection-observer',
        willChangeHints: true,
        cssContainment: true,
        gpu3DReliable: true,
        maxBoxShadowLayers: 5, // Gecko handles box-shadows well
        backdropFilterPerformant: css.backdropFilter,
    };
}

function resolveFallbackStrategy(browserName: string, css: CSSFeatures): BrowserRenderStrategy {
    return {
        engine: 'unknown',
        browserName,
        glassmorphism: css.backdropFilter ? 'backdrop-filter' : 'opacity-only',
        animation: 'css-transitions',
        scroll: 'intersection-observer',
        willChangeHints: false,
        cssContainment: false,
        gpu3DReliable: false,
        maxBoxShadowLayers: 2,
        backdropFilterPerformant: false,
    };
}

// ---------------------------------------------------------------------------
//  Feature detection helpers
// ---------------------------------------------------------------------------

function supportsScrollTimeline(): boolean {
    if (typeof CSS === 'undefined') return false;
    return CSS.supports?.('animation-timeline: scroll()') ?? false;
}

// ---------------------------------------------------------------------------
//  CSS output helpers — generate browser-optimal styles
// ---------------------------------------------------------------------------

/**
 * Returns optimal glassmorphism CSS properties for the current strategy.
 * Components can spread this into their style prop.
 */
export function getGlassmorphismStyles(
    strategy: BrowserRenderStrategy,
    blurPx: number,
    bgOpacity: number
): Record<string, string> {
    switch (strategy.glassmorphism) {
        case 'backdrop-filter':
            return {
                backdropFilter: `blur(${blurPx}px)`,
                WebkitBackdropFilter: `blur(${blurPx}px)`,
                backgroundColor: `rgba(255, 255, 255, ${bgOpacity})`,
            };
        case 'pseudo-layer':
            // Pseudo-layer approach: component should render a ::before with blur
            return {
                backgroundColor: `rgba(255, 255, 255, ${Math.min(bgOpacity + 0.15, 1)})`,
                '--glass-blur': `${blurPx}px`,
            };
        case 'svg-filter':
            return {
                filter: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='b'%3E%3CfeGaussianBlur stdDeviation='${blurPx}'/%3E%3C/filter%3E%3C/svg%3E#b")`,
                backgroundColor: `rgba(255, 255, 255, ${bgOpacity})`,
            };
        case 'opacity-only':
            return {
                backgroundColor: `rgba(255, 255, 255, ${Math.min(bgOpacity + 0.3, 0.95)})`,
            };
    }
}

/**
 * Returns optimal GPU promotion CSS for the current strategy.
 */
export function getGPUPromotionStyles(strategy: BrowserRenderStrategy): Record<string, string> {
    if (!strategy.gpu3DReliable) return {};
    if (!strategy.willChangeHints) {
        // Use transform3d for GPU promotion without will-change (Safari path)
        return { transform: 'translateZ(0)' };
    }
    return { willChange: 'transform' };
}

/**
 * Returns CSS containment value appropriate for the browser.
 */
export function getContainmentStyle(strategy: BrowserRenderStrategy): string {
    if (!strategy.cssContainment) return 'none';
    return 'layout style paint';
}
