/**
 * NEXT.JS PREP: next.config.ts template
 * Replaces: vite.config.ts
 * 
 * MAPPING FROM VITE:
 * - vite.config.ts resolve.alias → tsconfig.json paths (Next.js uses tsconfig paths natively)
 * - vite.config.ts plugins.react → built-in (SWC compiler)
 * - vite.config.ts plugins.compression → built-in (Next.js auto-compresses)
 * - vite.config.ts build.rollupOptions.manualChunks → built-in code splitting
 * - vite.config.ts css.lightningcss → Next.js uses PostCSS (keep postcss.config.js)
 * - vite.config.ts server.proxy → Not needed (API routes are same-origin)
 * - vite.config.ts preview.headers → next.config.ts headers()
 */

import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // React 19 strict mode
  reactStrictMode: true,

  // Turbopack for dev (Next.js 15 default)
  // turbo: {}, // Enabled by default in Next.js 15

  // Disable X-Powered-By header
  poweredByHeader: false,

  // Image optimization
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
    // Match current Vite image optimization settings
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // Experimental features
  experimental: {
    // Enable React Compiler (Next.js 15)
    // reactCompiler: true,

    // Optimize package imports (tree-shake large packages)
    optimizePackageImports: [
      'lucide-react',
      'framer-motion',
      '@react-three/drei',
      '@tanstack/react-query',
    ],
  },

  // Security headers (ported from vite.config.ts preview.headers + vercel.json)
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://newassets.hcaptcha.com https://hcaptcha.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' data: blob: https://*.r2.cloudflarestorage.com https://*.r2.dev",
              "font-src 'self' https://fonts.gstatic.com",
              "connect-src 'self' https://api.stripe.com https://*.sentry.io https://*.ingest.sentry.io https://*.r2.cloudflarestorage.com https://*.r2.dev",
              "frame-src 'self' https://js.stripe.com https://newassets.hcaptcha.com https://hcaptcha.com",
              "frame-ancestors 'self'",
              "base-uri 'self'",
              "form-action 'self'",
              "object-src 'none'",
            ].join('; '),
          },
        ],
      },
      // Static assets — immutable cache (ported from vercel.json)
      {
        source: '/fonts/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
          { key: 'Access-Control-Allow-Origin', value: '*' },
        ],
      },
    ];
  },

  // Redirects for old Vite SPA routes (if needed during transition)
  async redirects() {
    return [
      // Example: redirect old hash-based routes
      // { source: '/#/zabiegi', destination: '/pl/zabiegi', permanent: true },
    ];
  },

  // Webpack config (for Three.js compatibility)
  webpack: (config) => {
    // Three.js needs this for GLSL shader imports
    config.module.rules.push({
      test: /\.(glsl|vs|fs|vert|frag)$/,
      type: 'asset/source',
    });
    return config;
  },
};

export default withNextIntl(nextConfig);
