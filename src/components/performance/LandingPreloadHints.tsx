'use client';

import { useEffect } from 'react';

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
    useEffect(() => {
        if ('requestIdleCallback' in window) {
            const idleId = window.requestIdleCallback(
                () => {
                    const vendorScript = document.querySelector<HTMLScriptElement>(
                        'script[src*="framer-motion-vendor"]'
                    );
                    const match = vendorScript?.src?.match(/\.([a-f0-9]+)\.js/);
                    if (!match) return;
                    const el = document.createElement('link');
                    el.rel = 'prefetch';
                    el.as = 'script';
                    el.href = `/_next/static/chunks/framer-motion-vendor.${match[1]}.js`;
                    document.head.appendChild(el);
                },
                { timeout: 4000 }
            );
            return () => window.cancelIdleCallback(idleId);
        }
    }, []);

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
