/**
 * @file .storybook/preview.ts
 * @description Global Storybook decorators, parameters, and theme.
 *
 * Token CSS variables are injected via the generated stylesheet so every story
 * sees `--brand-plum-deep`, `--brand-champagne`, etc.
 */

import type { Preview } from '@storybook/react';
import '../src/app/globals.css'; // Tailwind base + CSS custom properties

const preview: Preview = {
    parameters: {
        // ─── Backgrounds ───────────────────────────────────────────────────────────
        backgrounds: {
            default: 'plum',
            values: [
                { name: 'plum', value: '#775262' },
                { name: 'deep', value: '#3B2030' },
                { name: 'white', value: '#FDFAF6' },
                { name: 'dark', value: '#1A0F14' },
            ],
        },

        // ─── Viewport ──────────────────────────────────────────────────────────────
        viewport: {
            viewports: {
                mobile: { name: 'Mobile (375)', styles: { width: '375px', height: '812px' } },
                tablet: { name: 'Tablet (768)', styles: { width: '768px', height: '1024px' } },
                desktop: { name: 'Desktop (1440)', styles: { width: '1440px', height: '900px' } },
            },
        },

        // ─── Controls ──────────────────────────────────────────────────────────────
        controls: {
            matchers: {
                color: /(background|color)$/i,
                date: /Date$/,
            },
        },

        // ─── Docs ──────────────────────────────────────────────────────────────────
        docs: {
            toc: true,
        },

        // ─── a11y ──────────────────────────────────────────────────────────────────
        a11y: {
            config: {
                rules: [
                    // Enforce WCAG AAA contrast on all interactive elements
                    { id: 'color-contrast', enabled: true },
                    { id: 'color-contrast-enhanced', enabled: true },
                ],
            },
        },
    },

    // ─── Tags ──────────────────────────────────────────────────────────────────
    tags: ['autodocs'],
};

export default preview;
