import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const withNextIntl = createNextIntlPlugin('./src/app/i18n/request.ts');

const nextConfig: NextConfig = {
    poweredByHeader: false,
    reactStrictMode: true,
    productionBrowserSourceMaps: true,
    compiler:
        process.env.NODE_ENV === 'production'
            ? {
                  removeConsole: {
                      exclude: ['error', 'warn'],
                  },
              }
            : undefined,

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
        ],
        deviceSizes: [640, 750, 828, 1080, 1200, 1920],
        imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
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
                        value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https: blob:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https: wss:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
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
                source: '/api/(.*)',
                headers: [{ key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate' }],
            },
            {
                source: '/_next/static/(.*)',
                headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
            },
        ];
    },

    experimental: {
        serverActions: {
            bodySizeLimit: '10mb',
        },
        optimizePackageImports: ['lucide-react'],
    },

    serverExternalPackages: ['dompurify', 'ws'],

    webpack(config, { isServer, nextRuntime }) {
        config.externals = config.externals || [];

        if (isServer) {
            // Prevent dompurify from being bundled on server (client-only)
            config.externals.push('dompurify');
            // Externalize @opentelemetry packages — they are Node-native and must
            // not be bundled into webpack vendor-chunks.
            if (nextRuntime !== 'edge') {
                config.externals.push(/^@opentelemetry\//);
            }
        }

        // Alias react-i18next to our next-intl compatibility wrapper
        config.resolve = config.resolve || {};
        config.resolve.alias = {
            ...config.resolve.alias,
            'react-i18next': require.resolve('./src/lib/i18n-compat.ts'),
        };

        return config;
    },
};

export default withNextIntl(nextConfig);
