/**
 * Cross-Browser Compatibility Layer
 *
 * Patches common browser inconsistencies and suppresses benign production
 * console errors across Chrome, Firefox, Edge, Brave, Vivaldi, Opera,
 * and lesser-known Chromium-based browsers.
 *
 * Must be imported early in the client-side entry (e.g. root layout or
 * ErrorBoundary mount) so patches apply before user-facing code runs.
 */

// ── Benign error patterns that can safely be suppressed in production ──
const SUPPRESSED_ERROR_PATTERNS: ReadonlyArray<string | RegExp> = [
    // ResizeObserver loop — benign, fires when observation delivery cannot
    // be completed within a single animation frame. All modern browsers.
    'ResizeObserver loop',
    /ResizeObserver loop completed with undelivered notifications/,

    // Non-passive event listener warnings (Chromium)
    'Added non-passive event listener',
    /\[Violation\] Added non-passive event listener/,

    // Third-party script errors that cannot be caught
    'Script error.',
    'Script error',

    // Service Worker lifecycle messages
    /^SW:/,

    // React hydration self-recovering warnings (non-critical)
    // Note: critical hydration mismatches still surface
    /did not match\. Server:/,

    // WebGL context lost (handled by Three.js internally)
    'WebGL context',
    /WEBGL_lose_context/,

    // AbortError from cancelled fetch requests during navigation
    'AbortError',
    /The operation was aborted/,
    /signal is aborted/,

    // Firefox-specific about:blank errors
    /about:blank/,

    // Chromium performance.mark duplicate warnings
    /Cannot create a mark with the same name/,
];

/**
 * Install production console error suppression.
 * Only suppresses known-benign patterns — genuine errors pass through.
 */
function installConsoleSuppression(): void {
    if (typeof window === 'undefined') return;
    if (process.env.NODE_ENV !== 'production') return;

    const originalError = console.error;
    const originalWarn = console.warn;

    function shouldSuppress(args: unknown[]): boolean {
        const message = args.map((arg) => (typeof arg === 'string' ? arg : String(arg))).join(' ');
        return SUPPRESSED_ERROR_PATTERNS.some((pattern) =>
            typeof pattern === 'string' ? message.includes(pattern) : pattern.test(message)
        );
    }

    console.error = (...args: unknown[]) => {
        if (shouldSuppress(args)) return;
        originalError.apply(console, args);
    };

    console.warn = (...args: unknown[]) => {
        if (shouldSuppress(args)) return;
        originalWarn.apply(console, args);
    };
}

/**
 * Suppress the global `error` event for ResizeObserver loop errors.
 * These fire as uncaught errors in Chromium and pollute error monitoring.
 */
function suppressResizeObserverGlobalError(): void {
    if (typeof window === 'undefined') return;

    window.addEventListener(
        'error',
        (event: ErrorEvent) => {
            if (
                event.message &&
                (event.message.includes('ResizeObserver loop') ||
                    event.message.includes(
                        'ResizeObserver loop completed with undelivered notifications'
                    ))
            ) {
                event.stopImmediatePropagation();
                event.preventDefault();
                return;
            }
        },
        true
    );
}

/**
 * Suppress unhandled rejection events from AbortController signals
 * when navigating away from a page mid-fetch.
 */
function suppressAbortRejections(): void {
    if (typeof window === 'undefined') return;

    window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
        const reason = event.reason;
        if (
            reason instanceof DOMException &&
            (reason.name === 'AbortError' || reason.code === DOMException.ABORT_ERR)
        ) {
            event.preventDefault();
            return;
        }
        // Also suppress "signal is aborted" TypeError from fetch
        if (reason instanceof TypeError && reason.message.includes('signal is aborted')) {
            event.preventDefault();
            return;
        }
    });
}

/**
 * Polyfill `crypto.randomUUID` for older browsers that lack it.
 * Uses crypto.getRandomValues as the entropy source.
 * Production browserslist targets (Chrome/Edge/Firefox ≥ mid-90s, Safari ≥ 15.4)
 * ship native `randomUUID`; this remains a no-op fast path for those and a
 * safety net for embedded WebViews or misconfigured clients.
 */
function polyfillCryptoRandomUUID(): void {
    if (typeof crypto === 'undefined') return;
    if (typeof crypto.randomUUID === 'function') return;

    // Polyfill using crypto.getRandomValues (widely supported)
    Object.defineProperty(crypto, 'randomUUID', {
        value: function randomUUID(): string {
            const bytes = new Uint8Array(16);
            crypto.getRandomValues(bytes);
            // Set version 4 bits
            bytes[6] = (bytes[6] & 0x0f) | 0x40;
            // Set variant bits
            bytes[8] = (bytes[8] & 0x3f) | 0x80;

            const hex = Array.from(bytes)
                .map((b) => b.toString(16).padStart(2, '0'))
                .join('');

            return [
                hex.slice(0, 8),
                hex.slice(8, 12),
                hex.slice(12, 16),
                hex.slice(16, 20),
                hex.slice(20, 32),
            ].join('-');
        },
        writable: false,
        enumerable: false,
        configurable: true,
    });
}

/**
 * Polyfill `requestIdleCallback` for Safari and older Firefox.
 * Falls back to setTimeout with a 50ms budget.
 */
function polyfillRequestIdleCallback(): void {
    if (typeof window === 'undefined') return;
    if (typeof window.requestIdleCallback === 'function') return;

    (window as Window & { requestIdleCallback: typeof requestIdleCallback }).requestIdleCallback = (
        callback: IdleRequestCallback
    ): number => {
        const start = Date.now();
        return window.setTimeout(() => {
            callback({
                didTimeout: false,
                timeRemaining: () => Math.max(0, 50 - (Date.now() - start)),
            });
        }, 1) as unknown as number;
    };

    (window as Window & { cancelIdleCallback: typeof cancelIdleCallback }).cancelIdleCallback = (
        id: number
    ): void => {
        clearTimeout(id);
    };
}

/**
 * Apply CSS custom property fallbacks for browsers with limited support.
 * Sets data attributes on <html> for CSS targeting.
 */
function applyBrowserDataAttributes(): void {
    if (typeof document === 'undefined') return;

    const html = document.documentElement;
    const ua = navigator.userAgent;

    // Browser identification data attributes for CSS targeting
    if (/Firefox/i.test(ua)) {
        html.setAttribute('data-browser', 'firefox');
    } else if (/Edg\//i.test(ua)) {
        html.setAttribute('data-browser', 'edge');
    } else if (/Vivaldi/i.test(ua)) {
        html.setAttribute('data-browser', 'vivaldi');
    } else if (/OPR\//i.test(ua)) {
        html.setAttribute('data-browser', 'opera');
    } else if (/^((?!chrome|android).)*safari/i.test(ua)) {
        html.setAttribute('data-browser', 'safari');
    } else if (/Chrome/i.test(ua)) {
        // Covers Chrome, Brave, and other Chromium forks
        html.setAttribute('data-browser', 'chromium');
    }

    // Feature detection attributes
    const cssSupports = typeof CSS !== 'undefined' && typeof CSS.supports === 'function';

    if (
        cssSupports &&
        (CSS.supports('backdrop-filter', 'blur(10px)') ||
            CSS.supports('-webkit-backdrop-filter', 'blur(10px)'))
    ) {
        html.setAttribute('data-supports-backdrop', 'true');
    }

    if (typeof document !== 'undefined' && 'startViewTransition' in document) {
        html.setAttribute('data-supports-vt', 'true');
    }

    if (cssSupports && CSS.supports('content-visibility', 'auto')) {
        html.setAttribute('data-supports-cv', 'true');
    }

    // Detect if environment safe-area-inset is supported (iOS notch)
    if (cssSupports && CSS.supports('padding-top', 'env(safe-area-inset-top)')) {
        html.setAttribute('data-supports-env', 'true');
    }
}

/**
 * Fix Safari-specific rendering issues with backdrop-filter
 * inside nested transform contexts.
 */
function fixSafariBackdropFilter(): void {
    if (typeof window === 'undefined') return;
    const ua = navigator.userAgent;
    const isSafariUA = /^((?!chrome|android).)*safari/i.test(ua);
    if (!isSafariUA) return;

    // Safari sometimes drops backdrop-filter in deeply nested transform
    // contexts. Adding a minimal 3D transform to the body forces GPU
    // compositing and prevents the bug.
    document.documentElement.style.setProperty('-webkit-transform', 'translate3d(0,0,0)');
}

/**
 * Fix Firefox scrollbar rendering for glassmorphic containers.
 * Firefox needs explicit thin scrollbar styling that doesn't conflict
 * with backdrop-filter compositing.
 */
function fixFirefoxScrollbars(): void {
    if (typeof window === 'undefined') return;
    if (!/Firefox/i.test(navigator.userAgent)) return;

    // Firefox uses scrollbar-width CSS which is already set in responsive.css
    // This ensures it applies to dynamically created containers too
    const style = document.createElement('style');
    style.textContent = `
        * { scrollbar-width: thin; }
    `;
    document.head.appendChild(style);
}

/**
 * Initialize all cross-browser compatibility patches.
 * Call this once during application bootstrap.
 */
export function initCrossBrowserCompat(): void {
    // Polyfills (safe to run multiple times)
    polyfillCryptoRandomUUID();
    polyfillRequestIdleCallback();

    // Browser-specific fixes
    applyBrowserDataAttributes();
    fixSafariBackdropFilter();
    fixFirefoxScrollbars();

    // Production error suppression
    installConsoleSuppression();
    suppressResizeObserverGlobalError();
    suppressAbortRejections();
}

export default initCrossBrowserCompat;
