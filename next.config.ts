import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const withNextIntl = createNextIntlPlugin('./src/app/i18n/request.ts');

/* Optional bundle analyzer — activated via ANALYZE=true */
type NextConfigEnhancer = (config: NextConfig) => NextConfig;

const withBundleAnalyzer: NextConfigEnhancer = (() => {
    if (process.env.ANALYZE !== 'true') {
        return (config: NextConfig) => config;
    }

    try {
        const analyzerFactory = require('@next/bundle-analyzer') as (options: {
            enabled: boolean;
        }) => NextConfigEnhancer;
        return analyzerFactory({ enabled: true });
    } catch {
        return (config: NextConfig) => config;
    }
})();

const THIRD_PARTY_STATIC_CACHE =
    'public, max-age=604800, s-maxage=604800, stale-while-revalidate=2592000';
const THIRD_PARTY_DYNAMIC_CACHE =
    'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400';

const nextConfig: NextConfig = {
    poweredByHeader: false,
    reactStrictMode: true,
    productionBrowserSourceMaps: false,
    eslint: {
        ignoreDuringBuilds: false,
    },
    typescript: {
        ignoreBuildErrors: true,
    },
    compiler:
        process.env.NODE_ENV === 'production'
            ? {
                  removeConsole: {
                      exclude: ['error', 'warn'],
                  },
              }
            : undefined,
    modularizeImports: {
        'lucide-react': {
            transform: 'lucide-react/dist/esm/icons/{{kebabCase member}}',
        },
    },

    env: {
        NEXT_PUBLIC_APP_VERSION:
            process.env.NEXT_PUBLIC_APP_VERSION ?? process.env.npm_package_version ?? 'unknown',
        NEXT_PUBLIC_GIT_COMMIT:
            process.env.NEXT_PUBLIC_GIT_COMMIT ?? process.env.VERCEL_GIT_COMMIT_SHA ?? 'unknown',
    },

    images: {
        formats: ['image/avif', 'image/webp'],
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
        ],
        deviceSizes: [360, 640, 750, 828, 1080, 1200, 1440, 1920, 2048, 2560],
        imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
        qualities: [40, 50, 60, 75, 85, 90],
        minimumCacheTTL: 60 * 60 * 24 * 30, // 30 days
    },

    async headers() {
        return [
            {
                source: '/(.*)',
                headers: [
                    { key: 'X-Content-Type-Options', value: 'nosniff' },
                    { key: 'X-Frame-Options', value: 'DENY' },
                    { key: 'X-XSS-Protection', value: '1; mode=block' },
                    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
                    {
                        key: 'Content-Security-Policy',
                        value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.hcaptcha.com https://newassets.hcaptcha.com https://hcaptcha.com https://va.vercel-scripts.com https://vercel.live https://www.googletagmanager.com https://static.hotjar.com https://script.hotjar.com https://cdn.mxpnl.com https://t.contentsquare.net https://us-assets.i.posthog.com https://eu-assets.i.posthog.com; script-src-elem 'self' 'unsafe-inline' 'unsafe-eval' https://js.hcaptcha.com https://newassets.hcaptcha.com https://hcaptcha.com https://va.vercel-scripts.com https://vercel.live https://www.googletagmanager.com https://static.hotjar.com https://script.hotjar.com https://cdn.mxpnl.com https://t.contentsquare.net https://us-assets.i.posthog.com https://eu-assets.i.posthog.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https: blob:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https: wss: https://hcaptcha.com https://newassets.hcaptcha.com https://va.vercel-scripts.com https://vitals.vercel-insights.com https://us.i.posthog.com https://eu.i.posthog.com; worker-src 'self' blob:; child-src 'self' blob:; frame-src 'self' https://js.hcaptcha.com https://newassets.hcaptcha.com https://hcaptcha.com https://www.youtube.com https://www.youtube-nocookie.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
                    },
                    {
                        key: 'Permissions-Policy',
                        value: 'camera=(), microphone=(), geolocation=(), payment=(self)',
                    },
                    {
                        key: 'Strict-Transport-Security',
                        value: 'max-age=63072000; includeSubDomains; preload',
                    },
                ],
            },
            {
                source: '/api/optimize-image',
                headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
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
                source: '/_next/static/(.*)',
                headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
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
                source: '/Gallery/(.*)',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
                    },
                ],
            },
            {
                source: '/icons/(.*)',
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
                source: '/third-party/posthog/surveys.js',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: THIRD_PARTY_STATIC_CACHE,
                    },
                ],
            },
            {
                source: '/third-party/posthog/dead-clicks-autocapture.js',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: THIRD_PARTY_STATIC_CACHE,
                    },
                ],
            },
            {
                source: '/third-party/posthog/web-vitals.js',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: THIRD_PARTY_STATIC_CACHE,
                    },
                ],
            },
            {
                source: '/third-party/posthog/config.js',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: THIRD_PARTY_DYNAMIC_CACHE,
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
                source: '/third-party/gtag/js',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: THIRD_PARTY_DYNAMIC_CACHE,
                    },
                ],
            },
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
                source: '/third-party/posthog/:path*',
                destination: 'https://eu-assets.i.posthog.com/static/:path*',
            },
            {
                source: '/third-party/vercel/:path*',
                destination: 'https://vercel.live/:path*',
            },
        ];
    },

    experimental: {
        ...(process.env.NEXT_EXPERIMENTAL_PPR === 'true' ? { ppr: 'incremental' as const } : {}),
        serverActions: {
            bodySizeLimit: '10mb',
        },
        optimizePackageImports: [
            'lucide-react',
            'framer-motion',
            'three',
            '@react-three/fiber',
            '@react-three/drei',
            '@tanstack/react-query',
            'zod',
            'zustand',
            'colord',
            'oklch',
            '@dnd-kit/core',
            '@dnd-kit/sortable',
            '@dnd-kit/utilities',
            'date-fns',
        ],
    },

    serverExternalPackages: [
        'dompurify',
        'ws',
        'sharp',
        'nodemailer',
        'bcryptjs',
        'jsonwebtoken',
        'stripe',
        'pg',
        'express',
        '@neondatabase/serverless',
        'drizzle-orm',
    ],

    webpack(config, { isServer, nextRuntime }) {
        config.externals = config.externals || [];

        if (isServer) {
            config.externals.push('dompurify');
            if (nextRuntime !== 'edge') {
                config.externals.push(/^@opentelemetry\//);
            }
        }

        if (!isServer) {
            config.optimization = config.optimization || {};
            config.optimization.splitChunks = {
                ...config.optimization.splitChunks,
                cacheGroups: {
                    ...(typeof config.optimization.splitChunks === 'object'
                        ? config.optimization.splitChunks.cacheGroups
                        : {}),
                    three: {
                        test: /[\\/]node_modules[\\/](three|@react-three)[\\/]/,
                        name: 'three-vendor',
                        chunks: 'async' as const,
                        priority: 30,
                        reuseExistingChunk: true,
                    },
                    framerMotion: {
                        test: /[\\/]node_modules[\\/]framer-motion[\\/]/,
                        name: 'framer-motion-vendor',
                        chunks: 'async' as const,
                        priority: 25,
                        reuseExistingChunk: true,
                    },
                    stripe: {
                        test: /[\\/]node_modules[\\/]@?stripe[\\/]/,
                        name: 'stripe-vendor',
                        chunks: 'async' as const,
                        priority: 20,
                        reuseExistingChunk: true,
                    },
                },
            };
        }

        config.resolve = config.resolve || {};
        config.resolve.alias = {
            ...config.resolve.alias,
            'react-i18next': require.resolve('./src/lib/i18n-compat.ts'),
        };

        return config;
    },
};

export default withBundleAnalyzer(withNextIntl(nextConfig));
