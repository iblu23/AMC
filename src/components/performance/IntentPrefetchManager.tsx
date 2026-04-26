import Script from 'next/script';

export function IntentPrefetchManager() {
    const prefetchScript = `
        (function () {
            var LOCALES = ['pl', 'en', 'de'];
            var MAX_PREFETCH_LINKS = 8;
            var prefetchedCount = 0;
            var prefetchedSet = new Set();

            var normalize = function (path) {
                var clean = path.split('?')[0].split('#')[0];
                return clean.endsWith('/') && clean.length > 1 ? clean.slice(0, -1) : clean;
            };

            var getLocale = function (pathname) {
                var firstPart = pathname.split('/').filter(Boolean)[0] || 'pl';
                return LOCALES.indexOf(firstPart) >= 0 ? firstPart : 'pl';
            };

            var isConstrainedNetwork = function () {
                var connection = navigator.connection || {};
                return Boolean(connection.saveData) ||
                    connection.effectiveType === '2g' ||
                    connection.effectiveType === 'slow-2g';
            };

            var isPrefetchablePath = function (pathname) {
                if (!pathname || pathname === '/') return false;
                if (pathname.startsWith('/api') || pathname.startsWith('/_next') || pathname.startsWith('/_vercel')) return false;
                if (/\\.[a-z0-9]+$/i.test(pathname)) return false; // static asset
                return true;
            };

            var addPrefetch = function (pathname) {
                if (prefetchedCount >= MAX_PREFETCH_LINKS) return;

                var normalizedPath = normalize(pathname);
                if (!isPrefetchablePath(normalizedPath)) return;
                if (prefetchedSet.has(normalizedPath)) return;
                if (document.querySelector("link[rel='prefetch'][href='" + normalizedPath + "']")) return;

                var link = document.createElement('link');
                link.rel = 'prefetch';
                link.as = 'document';
                link.href = normalizedPath;
                document.head.appendChild(link);

                prefetchedSet.add(normalizedPath);
                prefetchedCount += 1;
            };

            var onIntent = function (event) {
                var target = event.target;
                if (!(target instanceof Element)) return;

                var anchor = target.closest('a[href]');
                if (!anchor) return;

                try {
                    var url = new URL(anchor.href, window.location.origin);
                    if (url.origin !== window.location.origin) return;

                    var locale = getLocale(window.location.pathname);
                    var targetPath = normalize(url.pathname);
                    var localizedPrefix = '/' + locale + '/';
                    if (!targetPath.startsWith(localizedPrefix) && targetPath !== '/' + locale) return;

                    addPrefetch(targetPath);
                } catch (_error) {
                    // Ignore malformed URL values from third-party injected links.
                }
            };

            document.addEventListener('pointerenter', onIntent, true);
            document.addEventListener('focusin', onIntent, true);

            if (!isConstrainedNetwork()) {
                document.addEventListener('touchstart', onIntent, { passive: true, capture: true });
            }
        })();
    `;
    return (
        <Script
            id="cennik-intent-prefetch"
            strategy="lazyOnload"
            dangerouslySetInnerHTML={{
                __html: prefetchScript,
            }}
        />
    );
}
