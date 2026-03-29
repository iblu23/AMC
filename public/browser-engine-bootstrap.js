(function () {
    try {
        var ua = navigator.userAgent || '';
        var root = document.documentElement;
        var isFirefox = /Firefox/i.test(ua);
        var isWebkit =
            /Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Brave|Vivaldi|SamsungBrowser/i.test(ua);
        var isBlink = /Chrome|Chromium|Edg|OPR|Brave|Vivaldi|SamsungBrowser/i.test(ua);
        var engine = isFirefox ? 'gecko' : isWebkit ? 'webkit' : isBlink ? 'blink' : 'unknown';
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
    } catch (_) {}
})();
