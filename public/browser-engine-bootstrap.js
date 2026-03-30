/* global navigator, document */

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
