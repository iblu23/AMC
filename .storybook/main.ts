/**
 * @file .storybook/main.ts
 * @description Storybook 10.x configuration for the AMC Design System.
 *
 * Stories resolution:
 *   1. Design-system first (tokens, primitives, components, patterns)
 *   2. Feature-level stories (optional, co-located)
 *
 * Builder: Vite (via @storybook/react-vite) — shares tsconfig and tailwind config.
 */

import type { StorybookConfig } from '@storybook/react-vite';
import path from 'path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const config: StorybookConfig = {
    stories: [
        // Design-system foundation — always first
        '../src/design-system/**/*.stories.@(ts|tsx)',
        // Feature-level stories
        '../src/features/**/*.stories.@(ts|tsx)',
        // Legacy component stories
        '../src/components/**/*.stories.@(ts|tsx)',
    ],

    addons: [
        '@storybook/addon-essentials', // docs, controls, viewport, backgrounds, actions
        '@storybook/addon-interactions', // play() test runner
        '@storybook/addon-links',
        '@chromatic-com/storybook', // Chromatic visual snapshot integration
    ],

    framework: {
        name: '@storybook/react-vite',
        options: {},
    },

    viteFinal: async (config) => {
        // Mirror the @/* alias from tsconfig.json
        config.resolve = config.resolve ?? {};
        config.resolve.alias = {
            ...((config.resolve.alias as Record<string, string>) || {}),
            '@': path.resolve(__dirname, '../src'),
        };
        return config;
    },

    // TypeScript
    typescript: {
        check: false, // ts errors surface in the IDE and CI typecheck step
    },

    docs: {
        defaultName: 'Docs',
    },
};

export default config;
