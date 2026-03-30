import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: [
            {
                find: '@/domains',
                replacement: resolve(__dirname, 'src/features'),
            },
            {
                find: '@',
                replacement: resolve(__dirname, 'src'),
            },
        ],
    },
    test: {
        globals: true,
        environment: 'jsdom',
        setupFiles: './src/test/setup.js',
        css: true,
        exclude: [
            'node_modules/**',
            '**/node_modules/**',
            '**/.pnpm/**',
            'tests/**',
            'test-repo/**',
        ],
        coverage: {
            provider: 'v8',
            reporter: ['text', 'json', 'html'],
            exclude: ['node_modules/', 'src/test/', '**/*.test.{js,jsx}', '**/*.spec.{js,jsx}'],
        },
    },
});
