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
        </>
    );
}
