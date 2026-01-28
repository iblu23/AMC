import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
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
                passes: 3,
                unsafe_arrows: true,
                unsafe_methods: true
            },
            mangle: {
                safari10: true
            }
        },
        rollupOptions: {
            output: {
                manualChunks: (id) => {
                    if (id.indexOf('node_modules') !== -1) {
                        // React ecosystem - highest priority
                        if (id.indexOf('react-dom') !== -1) {
                            return 'react-vendor';
                        }
                        if (id.indexOf('react-router') !== -1) {
                            return 'react-vendor';
                        }
                        if (id.indexOf('react') !== -1 && id.indexOf('react-dom') === -1 && id.indexOf('react-router') === -1) {
                            return 'react-vendor';
                        }
                        // Animation library
                        if (id.indexOf('framer-motion') !== -1) {
                            return 'animation-vendor';
                        }
                        // Internationalization
                        if (id.indexOf('i18next') !== -1 || id.indexOf('i18n') !== -1) {
                            return 'i18n-vendor';
                        }
                        // Icons
                        if (id.indexOf('lucide-react') !== -1) {
                            return 'icons-vendor';
                        }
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
                }
            }
        },
        // Optimize chunk size
        chunkSizeWarningLimit: 800,
        // Enable CSS code splitting
        cssCodeSplit: true,
        // Source maps for production debugging (optional, remove if not needed)
        sourcemap: false,
        // Optimize asset inlining
        assetsInlineLimit: 2048,
        // Report compressed size
        reportCompressedSize: true
    },
    css: {
        postcss: './postcss.config.js',
        // Enable CSS modules optimization
        modules: {
            localsConvention: 'camelCase'
        }
    },
    server: {
        host: true
    },
    // Optimize dependencies
    optimizeDeps: {
        include: ['react', 'react-dom', 'react-router-dom', 'framer-motion'],
        exclude: []
    }
})
