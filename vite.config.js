import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [
        react({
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
                pure_funcs: ['console.log', 'console.info', 'console.debug', 'console.trace'],
                passes: 3,
                unsafe_arrows: true,
                unsafe_methods: true,
                unsafe_comps: true,
                unsafe_math: true,
                ecma: 2015,
                dead_code: true,
                unused: true,
            },
            mangle: {
                safari10: true,
                toplevel: true,
            },
            format: {
                comments: false,
                ecma: 2015,
            },
        },
        rollupOptions: {
            output: {
                manualChunks: (id) => {
                    if (id.includes('node_modules')) {
                        // React core - critical for initial load
                        if (
                            id.includes('/react/') ||
                            id.includes('\\react\\') ||
                            id.includes('scheduler')
                        ) {
                            return 'react-core';
                        }
                        if (id.includes('react-dom')) {
                            return 'react-dom';
                        }
                        if (id.includes('react-router')) {
                            return 'react-router';
                        }
                        // Three.js - split into separate chunks to reduce size
                        if (id.includes('three') && !id.includes('@react-three')) {
                            return 'three';
                        }
                        if (id.includes('@react-three') || id.includes('react-reconciler')) {
                            return 'react-three';
                        }
                        // Animation libraries - lazy loaded
                        if (id.includes('framer-motion')) {
                            return 'framer-motion';
                        }
                        // i18n - can be lazy loaded
                        if (id.includes('i18next') || id.includes('i18n')) {
                            return 'i18n';
                        }
                        // Query libraries
                        if (id.includes('@tanstack/react-query')) {
                            return 'react-query';
                        }
                        // Icons - separate chunk
                        if (id.includes('lucide-react')) {
                            return 'icons';
                        }
                        // Everything else in vendor
                        return 'vendor';
                    }
                },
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
        chunkSizeWarningLimit: 1000,
        cssCodeSplit: true,
        sourcemap: false,
        assetsInlineLimit: 4096,
        reportCompressedSize: true,
        cssMinify: true,
        modulePreload: {
            polyfill: true,
            resolveDependencies: (filename, deps) => {
                return deps.filter((dep) => !dep.includes('analytics'));
            },
        },
    },
    css: {
        postcss: './postcss.config.js',
        modules: {
            localsConvention: 'camelCase',
        },
    },
    server: {
        host: true,
    },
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
            'three',
            '@react-three/fiber',
            '@react-three/drei',
        ],
        exclude: ['@vercel/analytics', '@vercel/speed-insights'],
        force: false,
        esbuildOptions: {
            target: 'es2015',
            supported: {
                'top-level-await': true,
            },
        },
    },
    esbuild: {
        logOverride: { 'this-is-undefined-in-esm': 'silent' },
        legalComments: 'none',
    },
});
