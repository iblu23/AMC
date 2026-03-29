/**
 * Preload / prefetch directives for critical landing page resources.
 *
 * These hints tell the browser to start fetching important resources
 * before they are discovered by the parser, reducing LCP and FCP.
 */
export function LandingPreloadHints({ nonce }: { nonce?: string }) {
    return (
        <>
            {/* Preload the hero logo — above-fold, LCP candidate */}
            <link
                rel="preload"
                href="/Kwiatek.png"
                as="image"
                type="image/png"
                fetchPriority="high"
            />
            {/* Preload the header logo SVG */}
            <link rel="preload" href="/Napis.svg" as="image" type="image/svg+xml" />
            {/* DNS prefetch for image CDN */}
            <link rel="dns-prefetch" href="//pub-565505291ace4bbfb86082c8367bf66c.r2.dev" />
            <link
                rel="preconnect"
                href="https://pub-565505291ace4bbfb86082c8367bf66c.r2.dev"
                crossOrigin="anonymous"
            />
            <link
                rel="preconnect"
                href="https://cdn.artmedicalcenter.com"
                crossOrigin="anonymous"
            />
            <link rel="dns-prefetch" href="//cdn.artmedicalcenter.com" />
            <link rel="prefetch" href="/konsultacja" as="document" />
            <link rel="prefetch" href="/services" as="document" />
            <link rel="prefetch" href="/contact" as="document" />
            <link rel="prefetch" href="/nasze-centrum" as="document" />
            {/*
              Prefetch framer-motion vendor chunk during idle time.
              This chunk is needed for below-fold animations but should not block initial render.
              The modulepreload hint prepares it without executing.
            */}
            <script
                nonce={nonce}
                suppressHydrationWarning
                dangerouslySetInnerHTML={{
                    __html: `
if('requestIdleCallback' in window){
  window.requestIdleCallback(function(){
    var el=document.createElement('link');
    el.rel='prefetch';
    el.as='script';
    el.href='/_next/static/chunks/framer-motion-vendor.'+document.querySelector('script[src*="framer-motion-vendor"]')?.src?.match(/\\.([a-f0-9]+)\\.js/)?.[1]+'.js';
    if(el.href.indexOf('undefined')===-1) document.head.appendChild(el);
  },{timeout:4000});
}
`,
                }}
            />
            <script
                nonce={nonce}
                suppressHydrationWarning
                dangerouslySetInnerHTML={{
                    __html: `
(function(){
    try {
        var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        var saveData = !!(conn && conn.saveData);
        var ect = (conn && conn.effectiveType) || '';
        var downlink = (conn && conn.downlink) || 0;
        var aggressive = !saveData && ect === '4g' && downlink >= 8;
        if (!aggressive) return;

        var prefetch = function(href, asType){
            var el = document.createElement('link');
            el.rel = 'prefetch';
            el.href = href;
            if (asType) el.as = asType;
            document.head.appendChild(el);
        };

        var run = function(){
            prefetch('/api/optimize-image?src=%2FKwiatek.png&width=1200&quality=78&format=webp','image');
            prefetch('/api/optimize-image?src=%2FKwiatek.png&width=1600&quality=60&format=avif','image');
            prefetch('/pl/konsultacja','document');
            prefetch('/en/konsultacja','document');
            prefetch('/de/konsultacja','document');
        };

        if ('requestIdleCallback' in window) {
            window.requestIdleCallback(run, { timeout: 2500 });
        } else {
            setTimeout(run, 1200);
        }
    } catch (_) {}
})();
`,
                }}
            />
        </>
    );
}
