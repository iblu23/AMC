import Script from 'next/script';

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
             * NOTE: Kwiatek.png is intentionally NOT preloaded here.
             * SmartImage with priority=true passes through to Next.js <Image priority>,
             * which automatically emits a preload for the optimised /_next/image URL.
             * A raw preload for /Kwiatek.png would never be consumed by any <img> element
             * (the browser only sees the /_next/image URL) and would produce a
             * "preloaded but not used" browser warning.
             */}
            {/* LCP preload — Hero team carousel first image (1600px optimized WebP).
             *  imagesrcset/imagesizes mirror the <img> element in Hero.tsx TeamPhotosCarousel.
             *  The browser uses this as a hint while it parses the full srcset. */}
            {/* eslint-disable-next-line react/no-unknown-property */}
            <link
                rel="preload"
                as="image"
                href="https://pub-565505291ace4bbfb86082c8367bf66c.r2.dev/home-team-001-w1600.webp"
                imageSrcSet="https://pub-565505291ace4bbfb86082c8367bf66c.r2.dev/home-team-001-w640.webp 640w, https://pub-565505291ace4bbfb86082c8367bf66c.r2.dev/home-team-001-w960.webp 960w, https://pub-565505291ace4bbfb86082c8367bf66c.r2.dev/home-team-001-w1280.webp 1280w, https://pub-565505291ace4bbfb86082c8367bf66c.r2.dev/home-team-001-w1600.webp 1600w"
                // eslint-disable-next-line react/no-unknown-property
                imageSizes="(max-width: 767px) 100vw, (max-width: 1279px) 92vw, 1320px"
                fetchPriority="high"
            />
            {/* Preload the header logo SVG */}
            <link rel="preload" href="/Napis.svg" as="image" type="image/svg+xml" />
            {/* Preconnect to critical origins */}
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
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
            <Script
                id="cennik-framer-vendor-prefetch"
                strategy="lazyOnload"
                dangerouslySetInnerHTML={{
                    __html: '(function(){var run=function(){try{var script=document.querySelector(\'script[src*="framer-motion-vendor"]\');var src=script&&script.src?script.src:\'\';var match=src.match(/\\.([a-f0-9]+)\\.js/);if(!match)return;var href=\'/_next/static/chunks/framer-motion-vendor.\'+match[1]+\'.js\';if(document.querySelector(\'link[rel="prefetch"][href="\'+href+\'"]\'))return;var l=document.createElement(\'link\');l.rel=\'prefetch\';l.as=\'script\';l.href=href;document.head.appendChild(l);}catch(_e){}};if(\'requestIdleCallback\'in window){window.requestIdleCallback(run,{timeout:4000});}else{setTimeout(run,1200);}})();',
                }}
            />
        </>
    );
}
