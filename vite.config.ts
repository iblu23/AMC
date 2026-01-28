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
                drop_debugger: true
            }
        },
        rollupOptions: {
            output: {
                manualChunks: {
                    'react-vendor': ['react', 'react-dom', 'react-router-dom'],
                    'animation-vendor': ['framer-motion'],
                    'i18n-vendor': ['i18next', 'react-i18next', 'i18next-browser-languagedetector']
                }
            }
        }
    },
    css: {
        postcss: './postcss.config.js'
    },
    server: {
        host: true
    }
})
