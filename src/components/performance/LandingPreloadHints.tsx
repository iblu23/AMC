/**
 * Preload / prefetch directives for critical landing page resources.
 *
 * These hints tell the browser to start fetching important resources
 * before they are discovered by the parser, reducing LCP and FCP.
 *
 * DOCUMENT PREFETCHES REMOVED — prefetching page routes (e.g. /konsultacja,
 * /services, /contact, /nasze-centrum and their locale variants) was causing
 * edge request amplification: each prefetch hit the global middleware matcher,
 * and non-locale paths triggered locale redirects, multiplying edge
 * request count per page view.  Only static asset preloads and CDN
 * connection hints are retained.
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
            {/*
              Document prefetches for /konsultacja, /services, /contact,
              /nasze-centrum intentionally removed to prevent edge request
              amplification.  Navigation speed is preserved by Next.js router
              cache and viewport-based prefetch on the <Link> components.
            */}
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
            {/*
              Aggressive idle-time document prefetches for locale variants
              (/pl/konsultacja, /en/konsultacja, /de/konsultacja) and
              optimize-image API calls intentionally removed.
              Each of those generated additional edge function invocations.
              The framer-motion chunk prefetch above is safe because it
              targets /_next/static/ which is excluded from the middleware
              matcher.
            */}
        </>
    );
}
