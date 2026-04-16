/* global navigator, document */
/*
 * Browser-engine detection bootstrap.
 *
 * NOTE: As of 2026-04, this script is also inlined in <head> via
 * `src/app/layout.tsx` (BROWSER_ENGINE_BOOTSTRAP_INLINE) to eliminate
 * a render-blocking network request on the LCP critical path. This file
 * is retained for backward compatibility with:
 *   1. Previously-cached HTML that still references /browser-engine-bootstrap.js
 *   2. Edge/CDN responses that may race the deploy
 *   3. Any external embed that relies on the asset URL
 * Keep the logic here in sync with the inline copy in `src/app/layout.tsx`.
 */

(function () {
    try {
        const ua = navigator.userAgent || '';
        const root = document.documentElement;
        const isFirefox = /Firefox/i.test(ua);
        const isWebkit =
            /Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Brave|Vivaldi|SamsungBrowser/i.test(ua);
        const isBlink = /Chrome|Chromium|Edg|OPR|Brave|Vivaldi|SamsungBrowser/i.test(ua);
        const engine = isFirefox ? 'gecko' : isWebkit ? 'webkit' : isBlink ? 'blink' : 'unknown';
        root.setAttribute('data-browser-engine', engine);
        if (engine === 'gecko') {
            root.style.setProperty('--amc-glass-max-blur', '8px');
            root.style.setProperty('--amc-glass-max-layers', '1');
            root.style.setProperty('--amc-glass-pseudo-fallback', '1');
        } else if (engine === 'webkit') {
            root.style.setProperty('--amc-glass-max-blur', '12px');
            root.style.setProperty('--amc-glass-max-layers', '2');
            root.style.setProperty('--amc-glass-pseudo-fallback', '1');
        } else if (engine === 'blink') {
            root.style.setProperty('--amc-glass-max-blur', '24px');
            root.style.setProperty('--amc-glass-max-layers', '4');
            root.style.setProperty('--amc-glass-pseudo-fallback', '0');
        }
    } catch {
        // Ignore engine detection failures during bootstrap.
    }
})();
