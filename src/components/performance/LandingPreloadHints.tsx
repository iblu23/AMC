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
export function LandingPreloadHints({ nonce: _nonce }: { nonce?: string }) {
    return (
        <>
            {/*
             * SmartImage with priority=true in FuturisticHeroPanel automatically
             * emits a preload for the optimised /_next/image URL - no manual preload needed.
             * The logo (Kwiatek.png) is the LCP element for the home page.
             */}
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
        </>
    );
}
