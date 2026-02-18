import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
    images: {
        remotePatterns: [
            { protocol: 'https', hostname: '*.r2.cloudflarestorage.com' },
            { protocol: 'https', hostname: '*.r2.dev' },
            { protocol: 'https', hostname: 'img.clerk.com' },
        ],
        formats: ['image/avif', 'image/webp'],
        minimumCacheTTL: 31536000,
        deviceSizes: [640, 750, 828, 1080, 1200, 1920],
        imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    },
    experimental: {
        serverActions: { bodySizeLimit: '10mb' },
        optimizePackageImports: [
            'lucide-react',
            'framer-motion',
            '@tanstack/react-query',
        ],
    },
    poweredByHeader: false,
    reactStrictMode: true,
    compress: true,
    productionBrowserSourceMaps: false,
    headers: async () => [
        {
            source: '/(.*)',
            headers: [
                { key: 'X-Content-Type-Options', value: 'nosniff' },
                { key: 'X-Frame-Options', value: 'DENY' },
                { key: 'X-XSS-Protection', value: '1; mode=block' },
                { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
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
            headers: [
                { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
            ],
        },
        {
            source: '/_next/image(.*)',
            headers: [
                {
                    key: 'Cache-Control',
                    value: 'public, max-age=86400, stale-while-revalidate=604800',
                },
            ],
        },
    ],
};

export default withNextIntl(nextConfig);
