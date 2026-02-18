import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { compression } from 'vite-plugin-compression2';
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
        // Pre-compress assets with gzip and brotli for faster serving
        compression({
            algorithms: ['gzip', 'brotliCompress'],
            exclude: [/\.(png|jpg|jpeg|webp|avif|gif|ico)$/],
        }),
        // Bundle analyzer — run with: ANALYZE=true npm run build
        ...(process.env.ANALYZE
            ? [
                  (async () => {
                      const { visualizer } = await import('rollup-plugin-visualizer');
                      return visualizer({
                          open: true,
                          filename: 'dist/bundle-report.html',
                          gzipSize: true,
                          brotliSize: true,
                          template: 'treemap',
                      });
                  })(),
              ]
            : []),
    ],
    base: '/',
    build: {
        target: 'esnext', // Use latest ES features for better performance
        cssTarget: 'esnext',
        minify: 'terser',
        sourcemap: process.env.NODE_ENV === 'development' ? 'inline' : false, // Inline source maps in dev for better debugging
        terserOptions: {
            compress: {
                drop_console: true,
                drop_debugger: true,
                passes: 2,
                ecma: 2020,
                dead_code: true,
                unused: true,
                pure_getters: true,
                hoist_funs: true,
            },
            mangle: true,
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

                    // App chunks - only group 3D components (heavy, shared)
                    // Do NOT group pages or general components — let lazy() create per-route chunks
                    if (id.includes('/src/components/3d/') || id.includes('/src/components/3D/')) {
                        return '3d-components';
                    }

                    // Theme Editor - split by feature for optimal lazy loading
                    if (id.includes('/theme-editor/')) {
                        // Precision design tools (heavy, specialized)
                        if (id.includes('precision/')) return 'theme-precision';

                        // Preview components (iframe bridge, heavy)
                        if (id.includes('preview/')) return 'theme-preview';

                        // Contextual object editor (2300+ lines, split separately)
                        if (id.includes('ContextualObjectEditor')) return 'theme-contextual';

                        // Environment engine (600+ lines, 3D-related)
                        if (id.includes('EnvironmentEngine')) return 'theme-environment';

                        // Page orchestrator (760+ lines, complex state)
                        if (id.includes('PageSectionOrchestrator')) return 'theme-orchestrator';

                        // Effect engines (heavy processing)
                        if (id.includes('EffectEngine') || id.includes('BackgroundEffects')) {
                            return 'theme-effects';
                        }

                        // Typography tools
                        if (id.includes('Typography') || id.includes('FontSettings')) {
                            return 'theme-typography';
                        }

                        // Color and palette tools
                        if (id.includes('Color') || id.includes('Palette')) {
                            return 'theme-colors';
                        }

                        // Remaining theme editor components
                        return 'theme-core';
                    }

                    // Admin components - split by manager type
                    if (id.includes('/admin/')) {
                        if (id.includes('StaffManager') || id.includes('StaffCalendar')) {
                            return 'admin-staff';
                        }
                        if (id.includes('BookingsManager') || id.includes('Booking')) {
                            return 'admin-bookings';
                        }
                        if (id.includes('GalleryManager') || id.includes('Gallery')) {
                            return 'admin-gallery';
                        }
                        if (id.includes('NewsManager') || id.includes('News')) {
                            return 'admin-news';
                        }
                        return 'admin-core';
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
        chunkSizeWarningLimit: 1000, // Increased limit to reduce warnings
        cssCodeSplit: true,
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
            'Content-Security-Policy': [
                "default-src 'self'",
                "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://newassets.hcaptcha.com https://hcaptcha.com", // unsafe-eval required for Three.js WebGL shader compilation
                "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
                "img-src 'self' data: blob: https://*.vercel-storage.com https://*.public.blob.vercel-storage.com https://*.r2.cloudflarestorage.com https://*.r2.dev",
                "font-src 'self' https://fonts.gstatic.com",
                "connect-src 'self' https://api.stripe.com https://*.sentry.io https://*.ingest.sentry.io https://*.r2.cloudflarestorage.com https://*.r2.dev",
                "frame-src 'self' https://js.stripe.com https://newassets.hcaptcha.com https://hcaptcha.com",
                "frame-ancestors 'self'",
                "base-uri 'self'",
                "form-action 'self'",
                "object-src 'none'",
            ].join('; '),
            'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
            'Cross-Origin-Opener-Policy': 'same-origin',
            'Cross-Origin-Resource-Policy': 'same-origin',
            'X-Frame-Options': 'SAMEORIGIN',
            'X-Content-Type-Options': 'nosniff',
            'Referrer-Policy': 'strict-origin-when-cross-origin',
            'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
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
        watch: {
            ignored: ['**/.mcp-servers/**', '**/node_modules/**', '**/.git/**'],
        },
        headers: {
            'Content-Security-Policy': [
                "default-src 'self'",
                "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://newassets.hcaptcha.com https://hcaptcha.com", // unsafe-eval required for Three.js WebGL shader compilation
                "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
                "img-src 'self' data: blob: https://*.vercel-storage.com https://*.public.blob.vercel-storage.com https://*.r2.cloudflarestorage.com https://*.r2.dev",
                "font-src 'self' https://fonts.gstatic.com",
                "connect-src 'self' ws://localhost:5173 wss://localhost:5173 https://api.stripe.com https://*.sentry.io https://*.ingest.sentry.io https://*.r2.cloudflarestorage.com https://*.r2.dev",
                "frame-src 'self' https://js.stripe.com https://newassets.hcaptcha.com https://hcaptcha.com",
                "frame-ancestors 'self'",
                "base-uri 'self'",
                "form-action 'self'",
                "object-src 'none'",
            ].join('; '),
            'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
            'Cross-Origin-Opener-Policy': 'same-origin',
            'Cross-Origin-Resource-Policy': 'same-origin',
            'X-Frame-Options': 'SAMEORIGIN',
            'X-Content-Type-Options': 'nosniff',
            'Referrer-Policy': 'strict-origin-when-cross-origin',
            'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
        },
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
            'lucide-react',
            'three',
            '@react-three/fiber',
            '@react-three/drei',
            'use-sync-external-store/shim/with-selector',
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
