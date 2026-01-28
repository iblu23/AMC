import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [
        react({
            // Optimize JSX runtime
            jsxRuntime: 'automatic',
        }),
    ],
    base: '/',
    build: {
        target: ['es2015', 'edge88', 'firefox78', 'chrome87', 'safari13'],
        cssTarget: ['chrome87', 'firefox78', 'safari13', 'edge88'],
        minify: 'terser',
        terserOptions: {
            compress: {
                drop_console: true,
                drop_debugger: true,
                pure_funcs: ['console.log', 'console.info', 'console.debug'],
                passes: 2, // Reduced from 3 for faster builds
                unsafe_arrows: true,
                unsafe_methods: true,
                ecma: 2015,
            },
            mangle: {
                safari10: true,
            },
            format: {
                comments: false,
            },
        },
        rollupOptions: {
            output: {
                manualChunks: (id) => {
                    if (id.includes('node_modules')) {
                        // React core - critical, loaded first
                        if (id.includes('react-dom')) {
                            return 'react-dom-vendor';
                        }
                        if (id.includes('react-router')) {
                            return 'react-router-vendor';
                        }
                        if (
                            id.includes('react') &&
                            !id.includes('react-dom') &&
                            !id.includes('react-router')
                        ) {
                            return 'react-vendor';
                        }
                        // Animation library - large, separate chunk
                        if (id.includes('framer-motion')) {
                            return 'animation-vendor';
                        }
                        // Internationalization - can be lazy loaded
                        if (id.includes('i18next') || id.includes('i18n')) {
                            return 'i18n-vendor';
                        }
                        // Icons - frequently used
                        if (id.includes('lucide-react')) {
                            return 'icons-vendor';
                        }
                        // Analytics - non-critical
                        if (
                            id.includes('@vercel/analytics') ||
                            id.includes('@vercel/speed-insights')
                        ) {
                            return 'analytics-vendor';
                        }
                        // React Query - data fetching
                        if (id.includes('@tanstack/react-query')) {
                            return 'query-vendor';
                        }
                        // Other vendors
                        return 'vendor';
                    }
                },
                // Optimize chunk file names
                chunkFileNames: 'assets/js/[name]-[hash].js',
                entryFileNames: 'assets/js/[name]-[hash].js',
                assetFileNames: (assetInfo) => {
                    const info = assetInfo.name?.split('.');
                    const ext = info?.[info.length - 1];
                    if (/png|jpe?g|svg|gif|tiff|bmp|ico|webp/i.test(ext ?? '')) {
                        return `assets/images/[name]-[hash][extname]`;
                    } else if (/woff|woff2|eot|ttf|otf/i.test(ext ?? '')) {
                        return `assets/fonts/[name]-[hash][extname]`;
                    }
                    return `assets/[ext]/[name]-[hash][extname]`;
                },
            },
        },
        // Optimize chunk size - increased for better caching
        chunkSizeWarningLimit: 1000,
        // Enable CSS code splitting
        cssCodeSplit: true,
        // Source maps disabled for production
        sourcemap: false,
        // Optimize asset inlining - smaller threshold for better caching
        assetsInlineLimit: 4096,
        // Report compressed size
        reportCompressedSize: true,
        // Module preload polyfill
        modulePreload: {
            polyfill: true,
        },
    },
    css: {
        postcss: './postcss.config.js',
        // Enable CSS modules optimization
        modules: {
            localsConvention: 'camelCase',
        },
    },
    server: {
        host: true,
    },
    // Optimize dependencies
    optimizeDeps: {
        include: [
            'react',
            'react-dom',
            'react-router-dom',
            'framer-motion',
            'i18next',
            'react-i18next',
            '@tanstack/react-query',
            'lucide-react',
        ],
        exclude: ['@vercel/analytics', '@vercel/speed-insights'],
        // Force optimize these dependencies
        force: false,
    },
    // Performance optimizations
    esbuild: {
        logOverride: { 'this-is-undefined-in-esm': 'silent' },
        legalComments: 'none',
    },
});
