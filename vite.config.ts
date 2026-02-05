import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [
        react({
            jsxRuntime: 'automatic',
            babel: {
                plugins: [
                    // Enable React Compiler optimizations if available
                    ...(process.env.NODE_ENV === 'development' ? [] : []),
                ],
            },
        }),
    ],
    base: '/',
    build: {
        target: 'esnext', // Use latest ES features for better performance
        cssTarget: 'esnext',
        minify: 'terser',
        terserOptions: {
            compress: {
                drop_console: true,
                drop_debugger: true,
                passes: 3, // Increased passes for better optimization
                ecma: 2020, // ES2020 for better compatibility
                dead_code: true,
                unused: true,
                pure_funcs: ['console.log', 'console.info', 'console.debug', 'console.warn'],
                pure_getters: true,
                unsafe_arrows: false,
                unsafe_methods: false,
                hoist_funs: true,
                hoist_vars: true,
            },
            mangle: {
                safari10: true,
                toplevel: true,
            },
            format: {
                comments: false,
                ecma: 2020,
            },
        },
        rollupOptions: {
            output: {
                // Enhanced chunking strategy with experimental features
                experimentalMinChunkSize: 1000,
                manualChunks: (id) => {
                    if (id.includes('node_modules')) {
                        // React ecosystem - critical chunks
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

                        // 3D libraries - separate for lazy loading
                        if (id.includes('three') && !id.includes('@react-three')) {
                            return 'three';
                        }
                        if (id.includes('@react-three') || id.includes('react-reconciler')) {
                            return 'react-three';
                        }

                        // Animation - lazy loaded
                        if (id.includes('framer-motion')) {
                            return 'framer-motion';
                        }

                        // Internationalization - lazy loaded
                        if (id.includes('i18next') || id.includes('i18n')) {
                            return 'i18n';
                        }

                        // State management
                        if (id.includes('@tanstack/react-query')) {
                            return 'react-query';
                        }

                        // UI libraries
                        if (id.includes('lucide-react')) {
                            return 'icons';
                        }

                        // Analytics and monitoring - separate chunk
                        if (id.includes('@vercel/') || id.includes('@sentry/')) {
                            return 'analytics';
                        }

                        // Large utilities
                        if (id.includes('dompurify')) {
                            return 'security';
                        }

                        // Everything else
                        return 'vendor';
                    }

                    // App chunks
                    if (id.includes('/src/components/3D/')) {
                        return '3d-components';
                    }
                    if (id.includes('/src/components/')) {
                        return 'components';
                    }
                    if (id.includes('/src/pages/')) {
                        return 'pages';
                    }

                    return undefined;
                },
                chunkFileNames: 'assets/js/[name]-[hash].js',
                entryFileNames: 'assets/js/[name]-[hash].js',
                assetFileNames: (assetInfo) => {
                    const info = assetInfo.name?.split('.');
                    const ext = info?.[info.length - 1];
                    if (/png|jpe?g|svg|gif|tiff|bmp|ico|webp|avif/i.test(ext ?? '')) {
                        return 'assets/images/[name]-[hash][extname]';
                    } else if (/woff|woff2|eot|ttf|otf/i.test(ext ?? '')) {
                        return 'assets/fonts/[name]-[hash][extname]';
                    } else if (/mp4|webm|ogg|mp3|wav|flac/i.test(ext ?? '')) {
                        return 'assets/media/[name]-[hash][extname]';
                    }
                    return 'assets/[ext]/[name]-[hash][extname]';
                },
                // Enhanced tree-shaking
                interop: 'compat',
                generatedCode: {
                    arrowFunctions: true,
                    constBindings: true,
                    objectShorthand: true,
                    reservedNamesAsProps: false,
                    symbols: true,
                },
            },
            treeshake: {
                preset: 'recommended',
                moduleSideEffects: (id) => {
                    // Mark side-effect free modules
                    return !id.includes('analytics') && !id.includes('sentry');
                },
            },
        },
        chunkSizeWarningLimit: 600, // Stricter limit for better performance
        cssCodeSplit: true,
        sourcemap: false,
        assetsInlineLimit: 4096, // Reduced for better caching
        reportCompressedSize: true,
        cssMinify: 'lightningcss',
        modulePreload: {
            polyfill: true,
            resolveDependencies: (_filename, deps) => {
                // Exclude analytics from preloading
                return deps.filter((dep) => !dep.includes('analytics') && !dep.includes('sentry'));
            },
        },
    },
    preview: {
        headers: {
            'Cache-Control': 'public, max-age=31536000, immutable',
            'X-Content-Type-Options': 'nosniff',
            'Referrer-Policy': 'strict-origin-when-cross-origin',
        },
    },
    css: {
        postcss: './postcss.config.js',
        modules: {
            localsConvention: 'camelCase',
            generateScopedName: '[name]__[local]___[hash:base64:5]',
        },
        lightningcss: {
            targets: {
                chrome: 90,
                firefox: 88,
                safari: 14,
                edge: 90,
            },
            drafts: {
                customMedia: true,
            },
        },
    },
    server: {
        host: true,
        port: 5173,
        proxy: {
            '/uploads': {
                target: 'http://localhost:3001',
                changeOrigin: true,
            },
            '/media': {
                target: 'http://localhost:3001',
                changeOrigin: true,
            },
            '/api': {
                target: 'http://localhost:3001',
                changeOrigin: true,
            },
            '/health': {
                target: 'http://localhost:3001',
                changeOrigin: true,
            },
        },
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
        exclude: ['@vercel/analytics', '@vercel/speed-insights', '@sentry/react'],
        force: false,
        esbuildOptions: {
            target: 'esnext',
            supported: {
                'top-level-await': true,
                'import-meta': true,
            },
            legalComments: 'none',
        },
    },
    esbuild: {
        logOverride: { 'this-is-undefined-in-esm': 'silent' },
        legalComments: 'none',
        target: 'esnext',
        supported: {
            'top-level-await': true,
        },
    },
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
            '@components': path.resolve(__dirname, './src/components'),
            '@pages': path.resolve(__dirname, './src/pages'),
            '@utils': path.resolve(__dirname, './src/utils'),
            '@hooks': path.resolve(__dirname, './src/hooks'),
            '@types': path.resolve(__dirname, './src/types'),
            '@assets': path.resolve(__dirname, './src/assets'),
        },
        conditions: ['import', 'module', 'browser', 'default'],
    },
    define: {
        __DEV__: JSON.stringify(process.env.NODE_ENV === 'development'),
        __PROD__: JSON.stringify(process.env.NODE_ENV === 'production'),
    },
});
