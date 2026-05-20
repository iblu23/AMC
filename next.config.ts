import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const withNextIntl = createNextIntlPlugin('./src/app/i18n/request.ts');
const analyzeReportsDir = process.env.ANALYZE_REPORT_DIR || '.next/analyze';
const enableDeepAnalyzeSourceMaps = process.env.ANALYZE_DEEP === 'true';
const THIRD_PARTY_DYNAMIC_CACHE = 'public, max-age=300, stale-while-revalidate=600';

/* Optional bundle analyzer — activated via ANALYZE=true */
type NextConfigEnhancer = (config: NextConfig) => NextConfig;

const withBundleAnalyzer: NextConfigEnhancer = (() => {
    if (process.env.ANALYZE !== 'true') {
        return (config: NextConfig) => config;
    }

    try {
        const analyzerFactory = require('@next/bundle-analyzer') as (options: {
            enabled: boolean;
            analyzerMode?: 'server' | 'static' | 'json' | 'disabled';
            openAnalyzer?: boolean;
            reportFilename?: string;
            generateStatsFile?: boolean;
            statsFilename?: string;
        }) => NextConfigEnhancer;
        return analyzerFactory({
            enabled: true,
            analyzerMode: 'static',
            openAnalyzer: false,
            reportFilename: `${analyzeReportsDir}/bundle-treemap.html`,
            generateStatsFile: true,
            statsFilename: `${analyzeReportsDir}/bundle-stats.json`,
        });
    } catch {
        return (config: NextConfig) => config;
    }
})();

export const ROUTE_PERFORMANCE_BUDGETS = {
    '/': { lcpMs: 1400, inpMs: 150, cls: 0.05 },
    '/services': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/contact': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/konsultacja': { lcpMs: 1800, inpMs: 100, cls: 0.05 },
    '/konsultacje': { lcpMs: 1800, inpMs: 100, cls: 0.05 },
    '/cennik': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    // Primary navigation pages
    '/nasze-centrum': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/zespol': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/zabiegi': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/dla-pacjentow': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/aktualnosci': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/galeria': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/kontakt': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/admin/observability/overview': { lcpMs: 2200, inpMs: 200, cls: 0.08 },
} as const;

const nextConfig: NextConfig = {
    poweredByHeader: false,
    reactStrictMode: true,
    productionBrowserSourceMaps: enableDeepAnalyzeSourceMaps,
    turbopack: {
        resolveAlias: {
            'react-i18next': './src/lib/i18n-compat.ts',
        },
    },
    typescript: {
        ignoreBuildErrors: false,
    },
    compiler:
        process.env.NODE_ENV === 'production'
            ? {
                  // Remove ALL console statements in production for zero-error deployment.
                  // Error reporting is handled via ErrorBoundary + server-side logger.
                  // The client-logger already gates output behind isDev checks.
                  removeConsole: true,
                  // Strip test-only DOM attributes from production bundles — zero runtime cost.
                  reactRemoveProperties: {
                      properties: ['^data-testid$', '^data-cy$', '^data-test$'],
                  },
              }
            : undefined,
    modularizeImports: {
        'lucide-react': {
            transform: 'lucide-react/dist/esm/icons/{{kebabCase member}}',
        },
    },
    images: {
        formats: ['image/avif', 'image/webp'],
        localPatterns: [
            {
                pathname: '/uploads/**',
            },
            {
                pathname: '/_optimized/**',
            },
            {
                pathname: '/manifests/**',
            },
            {
                pathname: '/api/optimize-image',
            },
            {
                pathname: '/images/**',
            },
            {
                pathname: '/partners/**',
            },
            {
                pathname: '/Gallery/**',
            },
            {
                pathname: '/media/**',
            },
            {
                pathname: '/*.png',
            },
            {
                pathname: '/*.jpg',
            },
            {
                pathname: '/*.jpeg',
            },
            {
                pathname: '/*.webp',
            },
            {
                pathname: '/*.avif',
            },
            {
                pathname: '/*.svg',
            },
        ],
        remotePatterns: [
            {
                protocol: 'https',
                hostname: '*.r2.cloudflarestorage.com',
            },
            {
                protocol: 'https',
                hostname: '*.r2.dev',
            },
            {
                protocol: 'https',
                hostname: 'pub-565505291ace4bbfb86082c8367bf66c.r2.dev',
            },
            {
                protocol: 'https',
                hostname: 'artmedicalcenter.com',
            },
            {
                protocol: 'https',
                hostname: '*.artmedicalcenter.com',
            },
            {
                protocol: 'https',
                hostname: 'cdn.artmedicalcenter.com',
            },
            {
                protocol: 'https',
                hostname: 'www.artmedicalcenter.com',
            },
            {
                protocol: 'https',
                hostname: '*.public.blob.vercel-storage.com',
            },
        ],
        deviceSizes: [360, 414, 640, 750, 828, 1080, 1200, 1440, 1536, 1920, 2048, 2560],
        imageSizes: [
            16, 24, 32, 40, 48, 56, 64, 72, 96, 128, 160, 192, 256, 320, 384, 480, 512, 640,
        ],
        qualities: [45, 60, 75, 85, 90],
        minimumCacheTTL: 60 * 60 * 24 * 90, // 90 days
    },

    async headers() {
        return [
            {
                // Global Permissions-Policy header
                // Restricts unload to (none) to prevent third-party scripts from using deprecated unload event
                // - Modern alternatives: pagehide, visibilitychange, beforeunload
                // - Third-party scripts: if they attempt unload, browser will log advisory (no blocking)
                source: '/:path*',
                headers: [
                    {
                        key: 'Permissions-Policy',
                        value: 'unload=()', // Restrict unload to none; modern events work fine
                    },
                ],
            },
            {
                // LCP Early Hints for critical resources
                // Reduces Resource Load Delay from 4.2s to <200ms
                source: '/:path*',
                headers: [
                    {
                        key: 'Link',
                        value: '</Napis.svg>; rel=preload; as=image; fetchpriority=high, </Kwiatek.png>; rel=preload; as=image; fetchpriority=low',
                    },
                ],
                has: [
                    {
                        type: 'header',
                        key: 'sec-fetch-dest',
                        value: 'document',
                    },
                ],
            },
            {
                source: '/',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/'].cls}`,
                    },
                ],
            },
            {
                source: '/:locale(pl|en|de)',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/'].cls}`,
                    },
                ],
            },
            {
                source: '/services',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/services'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/services'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/services'].cls}`,
                    },
                ],
            },
            {
                source: '/:locale(pl|en|de)/services',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/services'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/services'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/services'].cls}`,
                    },
                ],
            },
            {
                source: '/contact',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/contact'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/contact'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/contact'].cls}`,
                    },
                ],
            },
            {
                source: '/:locale(pl|en|de)/contact',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/contact'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/contact'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/contact'].cls}`,
                    },
                ],
            },
            {
                source: '/konsultacja',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/konsultacja'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/konsultacja'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/konsultacja'].cls}`,
                    },
                ],
            },
            {
                source: '/:locale(pl|en|de)/konsultacja',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/konsultacja'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/konsultacja'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/konsultacja'].cls}`,
                    },
                ],
            },
            {
                source: '/cennik',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/cennik'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/cennik'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/cennik'].cls}`,
                    },
                ],
            },
            {
                source: '/:locale(pl|en|de)/cennik',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/cennik'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/cennik'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/cennik'].cls}`,
                    },
                ],
            },
            // ── Primary navigation pages — performance budgets ────────────────
            {
                source: '/nasze-centrum',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/nasze-centrum'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/nasze-centrum'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/nasze-centrum'].cls}`,
                    },
                ],
            },
            {
                source: '/:locale(pl|en|de)/nasze-centrum',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/nasze-centrum'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/nasze-centrum'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/nasze-centrum'].cls}`,
                    },
                ],
            },
            {
                source: '/zespol',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/zespol'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/zespol'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/zespol'].cls}`,
                    },
                ],
            },
            {
                source: '/:locale(pl|en|de)/zespol',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/zespol'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/zespol'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/zespol'].cls}`,
                    },
                ],
            },
            {
                source: '/zabiegi',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/zabiegi'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/zabiegi'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/zabiegi'].cls}`,
                    },
                ],
            },
            {
                source: '/:locale(pl|en|de)/zabiegi',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/zabiegi'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/zabiegi'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/zabiegi'].cls}`,
                    },
                ],
            },
            {
                source: '/dla-pacjentow',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/dla-pacjentow'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/dla-pacjentow'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/dla-pacjentow'].cls}`,
                    },
                ],
            },
            {
                source: '/:locale(pl|en|de)/dla-pacjentow',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/dla-pacjentow'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/dla-pacjentow'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/dla-pacjentow'].cls}`,
                    },
                ],
            },
            {
                source: '/aktualnosci',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/aktualnosci'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/aktualnosci'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/aktualnosci'].cls}`,
                    },
                ],
            },
            {
                source: '/:locale(pl|en|de)/aktualnosci',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/aktualnosci'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/aktualnosci'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/aktualnosci'].cls}`,
                    },
                ],
            },
            {
                source: '/galeria',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/galeria'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/galeria'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/galeria'].cls}`,
                    },
                ],
            },
            {
                source: '/:locale(pl|en|de)/galeria',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/galeria'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/galeria'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/galeria'].cls}`,
                    },
                ],
            },
            {
                source: '/kontakt',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/kontakt'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/kontakt'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/kontakt'].cls}`,
                    },
                ],
            },
            {
                source: '/:locale(pl|en|de)/kontakt',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/kontakt'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/kontakt'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/kontakt'].cls}`,
                    },
                ],
            },
            {
                source: '/konsultacje',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/konsultacje'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/konsultacje'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/konsultacje'].cls}`,
                    },
                ],
            },
            {
                source: '/:locale(pl|en|de)/konsultacje',
                headers: [
                    {
                        key: 'x-route-performance-budget',
                        value: `lcp=${ROUTE_PERFORMANCE_BUDGETS['/konsultacje'].lcpMs};inp=${ROUTE_PERFORMANCE_BUDGETS['/konsultacje'].inpMs};cls=${ROUTE_PERFORMANCE_BUDGETS['/konsultacje'].cls}`,
                    },
                ],
            },
            {
                source: '/api/optimize-image',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=31536000, s-maxage=31536000, immutable',
                    },
                ],
            },
            {
                source: '/api/auth/webauthn/:path*',
                headers: [
                    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
                    { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
                    { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
                    {
                        key: 'Permissions-Policy',
                        value: 'publickey-credentials-get=(self), publickey-credentials-create=(self)',
                    },
                ],
            },
            {
                source: '/sitemap.xml',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
                    },
                ],
            },
            {
                source: '/sitemap-en.xml',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
                    },
                ],
            },
            {
                source: '/sitemap-pl.xml',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
                    },
                ],
            },
            {
                source: '/sitemap-de.xml',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
                    },
                ],
            },
            {
                source: '/sitemap-international.xml',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
                    },
                ],
            },
            {
                source: '/performance/:path*',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
                    },
                ],
            },
            {
                source: '/Gallery/(.*)',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
                    },
                ],
            },
            {
                source: '/uploads/(.*)',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
                    },
                ],
            },
            {
                source: '/images/(.*)',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
                    },
                ],
            },
            {
                source: '/media/(.*)',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
                    },
                ],
            },
            {
                source: '/third-party/vercel/feedback.js',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: THIRD_PARTY_DYNAMIC_CACHE,
                    },
                ],
            },
            {
                source: '/:locale(pl|en|de)/third-party/vercel/feedback.js',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: THIRD_PARTY_DYNAMIC_CACHE,
                    },
                ],
            },
            {
                source: '/third-party/gtag/js',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: THIRD_PARTY_DYNAMIC_CACHE,
                    },
                ],
            },
            {
                source: '/:locale(pl|en|de)/third-party/gtag/js',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: THIRD_PARTY_DYNAMIC_CACHE,
                    },
                ],
            },
        ];
    },

    async redirects() {
        return [
            // Legacy procedure slugs (GSC: indexed URL redirects before HTML)
            {
                source: '/:locale(pl|en|de)/zabiegi/lifting-twarzy-wtorny',
                destination: '/:locale/zabiegi/lifting-twarzy',
                permanent: true,
            },
            {
                source: '/:locale(pl|en|de)/procedures/lifting-twarzy-wtorny',
                destination: '/:locale/procedures/lifting-twarzy',
                permanent: true,
            },
            // Polish locale — redirect English-segment paths to their Polish equivalents
            { source: '/pl/news', destination: '/pl/aktualnosci', permanent: true },
            { source: '/pl/news/:path+', destination: '/pl/aktualnosci/:path*', permanent: true },
            // /pl/procedures listing was missing a redirect (only slug+ was covered), causing
            // next-intl to handle it with a 307 rather than a cacheable 301.
            { source: '/pl/procedures', destination: '/pl/zabiegi', permanent: true },
            { source: '/pl/procedures/:slug+', destination: '/pl/zabiegi/:slug*', permanent: true },
            // Listing aliases missing from slug-only redirects (GSC: duplicate without user canonical)
            { source: '/en/zabiegi', destination: '/en/procedures', permanent: true },
            { source: '/de/zabiegi', destination: '/de/procedures', permanent: true },
            // Legacy marketing aliases → canonical locale paths (301 before HTML; avoids missing rel=canonical)
            { source: '/pl/blog', destination: '/pl/aktualnosci', permanent: true },
            { source: '/en/blog', destination: '/en/news', permanent: true },
            { source: '/de/blog', destination: '/de/news', permanent: true },
            { source: '/pl/contact', destination: '/pl/kontakt', permanent: true },
            { source: '/en/contact', destination: '/en/kontakt', permanent: true },
            { source: '/de/contact', destination: '/de/kontakt', permanent: true },
            {
                source: '/:locale(pl|en|de)/services',
                destination: '/:locale/nasze-centrum',
                permanent: true,
            },
            {
                source: '/:locale(pl|en|de)/konsultacje',
                destination: '/:locale/konsultacja',
                permanent: true,
            },
            {
                source: '/:locale(pl|en|de)/medical-travel',
                destination: '/:locale/international-plastic-surgery-poland',
                permanent: true,
            },
            {
                source: '/:locale(pl|en|de)/medical-travel/:path*',
                destination: '/:locale/international-plastic-surgery-poland',
                permanent: true,
            },
            { source: '/pl/patients', destination: '/pl/dla-pacjentow', permanent: true },
            {
                source: '/pl/patients/:path+',
                destination: '/pl/dla-pacjentow/:path*',
                permanent: true,
            },
            { source: '/pl/team', destination: '/pl/zespol', permanent: true },
            { source: '/pl/team/:path+', destination: '/pl/zespol/:path*', permanent: true },

            // English locale — redirect Polish-segment paths to their English equivalents
            { source: '/en/aktualnosci', destination: '/en/news', permanent: true },
            { source: '/en/aktualnosci/:path+', destination: '/en/news/:path*', permanent: true },
            { source: '/en/zabiegi/:slug+', destination: '/en/procedures/:slug*', permanent: true },
            { source: '/en/dla-pacjentow', destination: '/en/patients', permanent: true },
            {
                source: '/en/dla-pacjentow/:path+',
                destination: '/en/patients/:path*',
                permanent: true,
            },
            { source: '/en/zespol', destination: '/en/team', permanent: true },
            { source: '/en/zespol/:path+', destination: '/en/team/:path*', permanent: true },

            // German locale — redirect Polish-segment paths to their English equivalents
            { source: '/de/aktualnosci', destination: '/de/news', permanent: true },
            { source: '/de/aktualnosci/:path+', destination: '/de/news/:path*', permanent: true },
            { source: '/de/zabiegi/:slug+', destination: '/de/procedures/:slug*', permanent: true },
            { source: '/de/dla-pacjentow', destination: '/de/patients', permanent: true },
            {
                source: '/de/dla-pacjentow/:path+',
                destination: '/de/patients/:path*',
                permanent: true,
            },
            { source: '/de/zespol', destination: '/de/team', permanent: true },
            { source: '/de/zespol/:path+', destination: '/de/team/:path*', permanent: true },
        ];
    },

    async rewrites() {
        return [
            {
                source: '/:locale(pl|en|de)/third-party/gtag/js',
                destination: 'https://www.googletagmanager.com/gtag/js',
            },
            {
                source: '/:locale(pl|en|de)/third-party/gtag/js/:path*',
                destination: 'https://www.googletagmanager.com/gtag/js/:path*',
            },
            {
                source: '/third-party/gtag/js',
                destination: 'https://www.googletagmanager.com/gtag/js',
            },
            {
                source: '/third-party/gtag/js/:path*',
                destination: 'https://www.googletagmanager.com/gtag/js/:path*',
            },
            {
                source: '/third-party/vercel/:path*',
                destination: 'https://vercel.live/:path*',
            },
        ];
    },

    experimental: {
        serverActions: {
            bodySizeLimit: '10mb',
        },
        // CSS critical-path optimizations (2026-04-19 perf pass):
        //  - `cssChunking: 'strict'` produces deterministic per-route CSS chunks
        //    and preserves import order so the DeferredStylesBundle split is
        //    guaranteed to emit only after the critical layer.
        //  - `optimizeCss` enables Beasties (formerly Critters) to inline the
        //    per-route critical CSS at build time and swap the remaining
        //    stylesheets to a non-blocking media="print" pattern.
        //  - `inlineCss` inlines small (<8 KB) CSS chunks directly into the
        //    streamed HTML — ideal for the marketing/design-system chunk once
        //    CSS Modules are isolated into an async cacheGroup (see webpack
        //    splitChunks below).
        cssChunking: 'strict',
        optimizeCss: true,
        inlineCss: true,
        optimizePackageImports: [
            'lucide-react',
            'framer-motion',
            'three',
            '@react-three/fiber',
            '@tanstack/react-query',
            '@hookform/resolvers',
            'react-hook-form',
            'zod',
            'zustand',
            'clsx',
            'class-variance-authority',
            'colord',
            'oklch',
            '@dnd-kit/core',
            '@dnd-kit/sortable',
            '@dnd-kit/utilities',
            'date-fns',
            '@react-three/drei',
            '@tanstack/react-virtual',
            'ajv',

            'react-i18next',
            'i18next',
            'uuid',
        ],
    },

    serverExternalPackages: [
        'dompurify',
        'ws',
        'sharp',
        'nodemailer',
        'bcryptjs',
        'jsonwebtoken',
        'pg',
        'pg-pool',
        'pg-connection-string',
        'pgpass',
        'express',
        '@neondatabase/serverless',
        '@node-rs/argon2',
        'drizzle-orm',
        '@aws-sdk/client-s3',
        '@aws-sdk/lib-storage',
    ],

    webpack(config, { isServer, dev, nextRuntime }) {
        // ── Dev: reduce inotify watcher pressure ─────────────────────────────────
        if (dev) {
            config.watchOptions = {
                ...config.watchOptions,
                ignored: ['**/node_modules/**', '**/.git/**', '**/.next/**'],
            };
        }
        config.externals = config.externals || [];

        if (isServer) {
            config.externals.push('dompurify');
            if (nextRuntime !== 'edge') {
                config.externals.push(/^@opentelemetry\//);
                // Ensure pg and its sub-deps are never bundled in Node.js server
                // contexts (including instrumentation.ts which serverExternalPackages
                // does not cover).
                config.externals.push('pg', 'pg-pool', 'pg-connection-string', 'pgpass', 'split2');
            }
        }

        config.resolve = config.resolve || {};
        config.resolve.alias = {
            ...config.resolve.alias,
            'react-i18next': require.resolve('./src/lib/i18n-compat.ts'),
        };

        // Prevent Node.js modules from being bundled into the client
        if (!isServer) {
            config.resolve.fallback = {
                ...config.resolve.fallback,
                fs: false,
                path: false,
                stream: false,
                util: false,
                events: false,
                crypto: false,
            };
        }

        if (!isServer) {
            config.optimization = config.optimization || {};

            // Script parsing optimization for main-thread work reduction
            config.optimization.moduleIds = 'deterministic';
            config.optimization.chunkIds = 'deterministic';
            
            // Enable parser optimizations for faster script evaluation
            config.optimization.minimizer = config.optimization.minimizer || [];
            const TerserPlugin = require('terser-webpack-plugin');
            config.optimization.minimizer.push(
                new TerserPlugin({
                    terserOptions: {
                        compress: {
                            // Optimize for parsing speed
                            reduce_funcs: true,
                            reduce_vars: true,
                            // Remove console logs in production
                            pure_funcs: ['console.log', 'console.info', 'console.debug'],
                            // Optimize for modern browsers
                            ecma: 2020,
                        },
                        mangle: {
                            // Keep class names for debugging in dev
                            keep_classnames: dev,
                            keep_fnames: dev,
                        },
                        format: {
                            // Optimize output for faster parsing
                            comments: false,
                            ecma: 2020,
                        },
                    },
                    extractComments: false,
                    parallel: true, // Use multiple CPU cores
                })
            );

            // Balanced code-splitting: keep route isolation while avoiding tiny admin chunks.
            config.optimization.splitChunks = {
                chunks: 'all' as const,
                minSize: 20000,
                maxSize: 350000, // Avoid re-splitting intentional admin/editor bundles into many 56-76KB files.
                minRemainingSize: 0,
                maxAsyncRequests: 20,
                maxInitialRequests: 20,
                cacheGroups: {
                    ...(typeof config.optimization.splitChunks === 'object'
                        ? config.optimization.splitChunks.cacheGroups
                        : {}),

                    // ─ Admin isolation: must be declared BEFORE other groups (priority 95)
                    // Prevents admin UI code (QA components, FAQ generators, SEO command
                    // center) from leaking into shared vendor chunks used by marketing routes.
                    adminBundle: {
                        test: /[\\/]src[\\/](components[\\/]admin|app[\\/]\[locale\][\\/]\(admin\)|features[\\/]admin|services[\\/]adminApi)[\\/]/,
                        name: 'admin-bundle',
                        chunks: 'async' as const,
                        priority: 95,
                        reuseExistingChunk: true,
                        enforce: true,
                    },

                    // ─ NEW: Isolate React core and hydration (highest priority)
                    reactCore: {
                        test: /[\\/]node_modules[\\/](react|react-dom)[\\/]/,
                        name: 'react-core',
                        chunks: 'all' as const,
                        priority: 100,
                        reuseExistingChunk: true,
                        minChunks: 2,
                    },

                    // ─ NEW: Isolate device detection (used early, can be inlined)
                    deviceDetection: {
                        test: /[\\/]src[\\/](utils|lib)[\\/].*?Detection\.ts$/,
                        name: 'device-detection',
                        chunks: 'async' as const,
                        priority: 90,
                        reuseExistingChunk: true,
                        minChunks: 2,
                    },

                    // ─ NEW: i18n utilities — loaded after initial render
                    i18n: {
                        test: /[\\/]node_modules[\\/](react-i18next|i18next)[\\/]/,
                        name: 'i18n-vendor',
                        chunks: 'async' as const,
                        priority: 42,
                        reuseExistingChunk: true,
                        enforce: true,
                    },

                    // ─ NEW: Analytics — loaded post-FCP only
                    analytics: {
                        test: /[\\/]src[\\/]lib[\\/]analytics[\\/]/,
                        name: 'analytics-vendor',
                        chunks: 'async' as const,
                        priority: 41,
                        reuseExistingChunk: true,
                        enforce: true,
                    },

                    // ─ NEW: Performance orchestrator — loaded after first interaction
                    performanceOrchestrator: {
                        test: /[\\/]src[\\/]lib[\\/]performance[\\/]/,
                        name: 'performance-orchestrator',
                        chunks: 'async' as const,
                        priority: 39,
                        reuseExistingChunk: true,
                        enforce: true,
                    },

                    // CSS Modules from the design-system primitives are not
                    // needed on the first frame of any marketing route. Force
                    // them into an async chunk so Next.js never emits a
                    // render-blocking <link> for them on SSR.
                    designSystemStyles: {
                        test: /[\\/]src[\\/]design-system[\\/].+\.module\.css$/,
                        name: 'design-system-styles',
                        chunks: 'async' as const,
                        priority: 50,
                        reuseExistingChunk: true,
                        enforce: true,
                    },

                    // Admin-only CSS (procedure-manager-modal, observability
                    // surfaces) must never be shipped on a marketing route.
                    adminStyles: {
                        test: /[\\/]src[\\/](app[\\/]\[locale\][\\/]\(admin\)|components[\\/]admin)[\\/].+\.css$/,
                        name: 'admin-styles',
                        chunks: 'async' as const,
                        priority: 45,
                        reuseExistingChunk: true,
                        enforce: true,
                    },

                    // ─ UPDATED: three.js + Fiber — async only, never in initial preload chain.
                    // SafePremiumBackground loads Three.js via dynamic import() inside useEffect,
                    // so 'async' is correct: Three.js will never appear in the critical-path
                    // preload waterfall for marketing pages.
                    three: {
                        test: /[\\/]node_modules[\\/](three|@react-three)[\\/]/,
                        name: 'three-vendor',
                        chunks: 'async' as const,
                        priority: 40,
                        reuseExistingChunk: true,
                        enforce: true,
                        // Do not force-split Three.js. Multiple `three-vendor-*` files
                        // make route-level async roots look duplicated in analyzer output.
                        maxSize: 0,
                    },

                    // ─ Shared public services: publicApiClient and api.ts are used across
                    // multiple marketing async chunks (HomeMarketingBelowHero, GalleryAboutLazy,
                    // etc.). Extracting them once prevents duplicate copies.
                    // IMPORTANT: adminApi and galleryApi are admin-only and must NOT be included
                    // here — mixing them causes adminApi → AdminSessionManager to appear in
                    // marketing RSC manifests (boundary leak caught by postbuild guard).
                    sharedServices: {
                        test: /[\\/]src[\\/]services[\\/](publicApiClient|api)\.(ts|tsx|js|jsx)$/,
                        name: 'shared-services',
                        chunks: 'async' as const,
                        priority: 38,
                        reuseExistingChunk: true,
                        enforce: true,
                        minChunks: 2,
                    },

                    // ─ Shared hooks: useReducedMotion (+ browserDetection via its
                    // imports) is bundled into HomeMarketingBelowHero, GalleryAboutLazy,
                    // and the PremiumBackground async chunk independently.
                    sharedHooks: {
                        test: /[\\/]src[\\/]hooks[\\/]/,
                        name: 'shared-hooks',
                        chunks: 'async' as const,
                        priority: 37,
                        reuseExistingChunk: true,
                        enforce: true,
                        minChunks: 2,
                    },

                    /** Keeps scroll-narrative / motion helpers in one async chunk when pulled from multiple sections. */
                    marketingMotionShared: {
                        test: /[\\/]src[\\/]components[\\/]motion[\\/]/,
                        name: 'marketing-motion-shared',
                        chunks: 'async' as const,
                        priority: 36,
                        reuseExistingChunk: true,
                        enforce: true,
                        minChunks: 2,
                    },

                    framerMotion: {
                        test: /[\\/]node_modules[\\/]framer-motion[\\/]/,
                        name: 'framer-motion-vendor',
                        chunks: 'async' as const,
                        priority: 35,
                        reuseExistingChunk: true,
                        enforce: true,
                    },

                    dndKit: {
                        test: /[\\/]node_modules[\\/]@dnd-kit[\\/]/,
                        name: 'dndkit-vendor',
                        chunks: 'async' as const,
                        priority: 20,
                        reuseExistingChunk: true,
                    },

                    // ─ NEW: Chart library isolation (recharts, d3)
                    // Only loaded on pages using charts (analytics, dashboards)
                    charts: {
                        test: /[\\/]node_modules[\\/](recharts|d3.*)[\\/]/,
                        name: 'charts-vendor',
                        chunks: 'async' as const,
                        priority: 18,
                        reuseExistingChunk: true,
                        enforce: true,
                    },

                    // ─ NEW: Form libraries — only on booking/consultation routes
                    formLibraries: {
                        test: /[\\/]node_modules[\\/](react-hook-form|@hookform\/resolvers|zod)[\\/]/,
                        name: 'forms-vendor',
                        chunks: 'async' as const,
                        priority: 17,
                        reuseExistingChunk: true,
                        enforce: true,
                    },

                    // ─ NEW: Date utilities — loaded when needed
                    dateLibraries: {
                        test: /[\\/]node_modules[\\/](date-fns|@date-io)[\\/]/,
                        name: 'date-vendor',
                        chunks: 'async' as const,
                        priority: 16,
                        reuseExistingChunk: true,
                    },

                    // ─ NEW: QR/Barcode libraries — lazy loaded
                    qrLibraries: {
                        test: /[\\/]node_modules[\\/](qrcode|jsqr)[\\/]/,
                        name: 'qr-vendor',
                        chunks: 'async' as const,
                        priority: 15,
                        reuseExistingChunk: true,
                    },
                },
            };

            // ─ MODULE CONCATENATION GATE ───────────────────────────────────────────────
            // Only enable usedExports if we're NOT using experimental.optimizePackageEs
            // (they conflict — both try to analyze export usage globally).
            // Note: usedExports conflicts with cacheUnaffected (Turbopack) — skip on turbopack.
            const usingTurbopack =
                process.argv.includes('--turbopack') || process.env.TURBOPACK === 'true';
            if (!usingTurbopack) {
                config.optimization.usedExports = true;
                config.optimization.concatenateModules = true;
                config.optimization.sideEffects = true;
            }
        }

        return config;
    },
};

export default withBundleAnalyzer(withNextIntl(nextConfig));
