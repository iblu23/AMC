import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import react from 'eslint-plugin-react';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';
// @ts-ignore - eslint-config-next may not have types
import { default as nextPlugin } from '@next/eslint-plugin-next';
import noAmcLiterals from './eslint-rules/no-amc-literals.mjs';

export default [
    // Global ignores
    {
        ignores: [
            'dist/**',
            'node_modules/**',
            'build/**',
            'coverage/**',
            'test-results/**',
            'storybook-static/**',
            '.vercel/**',
            '.next/**',
            'ai-config/**',
            'ai-docs/**',
            'amc-agents/**',
            'amc-context/**',
            'amc-memory/**',
            'amc-systems/**',
            'skills/**',
            'graphify-out/**',
            'plans/**',
            'reports/**',
            'summaries/**',
            '.agents/**',
            '.claude/**',
            '.continue/**',
            '.kilocode/**',
            '.opencode/**',
            '.vscode/**',
            '.idea/**',
            'venv/**',
            '**/venv/**',
            '**/.venv/**',
            '**/site-packages/**',
            'public/sw.js',
            '**/*.d.ts',
            '**/*.d.js',
            'cursor-windsurf-ai-bypass/**',
            'debug-*.js',
            '.cursor/**',
            '.skills/**',
            '.syncause/**',
            'test-repo/**',
            'console-diagnostic.js',
            'extended-diagnostic.js',
            'simple-diagnostic.js',
            'theme-diagnostic.js',
            'reset-theme.js',
            'test-safari-theme.cjs',
        ],
    },

    {
        linterOptions: {
            reportUnusedDisableDirectives: 'off',
        },
    },

    // Base configuration for all files
    js.configs.recommended,

    // TypeScript configuration
    {
        files: ['**/*.{ts,tsx}'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'module',
            parser: tsparser,
            parserOptions: {
                ecmaFeatures: {
                    jsx: true,
                },
            },
            globals: {
                ...globals.browser,
                ...globals.es2022,
                ...globals.node,
            },
        },
        plugins: {
            '@typescript-eslint': tseslint,
        },
        rules: {
            // Override base rules for TypeScript
            'no-unused-vars': 'off',
            '@typescript-eslint/no-unused-vars': [
                'error',
                {
                    argsIgnorePattern: '^_',
                    varsIgnorePattern: '^_',
                },
            ],
            '@typescript-eslint/no-explicit-any': 'warn',
            'no-undef': 'off', // TypeScript handles this
        },
    },

    // Phase 1 governance: prevent new hardcoded AMC-specific literals in app source.
    {
        files: ['src/**/*.{ts,tsx,js,jsx}', 'scripts/**/*.{ts,js,mjs,cjs}'],
        ignores: ['scripts/audit-hardcoded-values.ts'],
        plugins: {
            local: {
                rules: {
                    'no-amc-literals': noAmcLiterals,
                },
            },
        },
        rules: {
            'local/no-amc-literals': 'error',
        },
    },

    // 3D bundle hygiene: keep Three.js isolated to explicit feature entry points.
    {
        files: ['src/**/*.{ts,tsx,js,jsx}'],
        rules: {
            'no-restricted-syntax': [
                'error',
                {
                    selector: 'ImportDeclaration[source.value=\'three\'] ImportNamespaceSpecifier',
                    message: 'Use named Three.js imports instead of `import * as THREE`.',
                },
                {
                    selector: 'ImportDeclaration[source.value=/^three\\/examples/]',
                    message:
                        'Load three/examples helpers only from a route-specific dynamic 3D module.',
                },
                {
                    selector: 'ImportDeclaration[source.value=/^@react-three\\/drei/]',
                    message:
                        'Avoid @react-three/drei in app source; prefer native R3F/Three primitives.',
                },
                {
                    selector:
                        'ImportDeclaration[source.value=/^(@react-three\\/postprocessing|@react-spring\\/three|postprocessing|@splinetool\\/react-spline)$/]',
                    message: 'Keep heavy 3D helper packages out of the application bundle.',
                },
            ],
        },
    },

    // Next.js configuration
    {
        files: ['**/*.{js,jsx,ts,tsx}'],
        plugins: {
            '@next/next': nextPlugin,
        },
        rules: {
            ...nextPlugin.configs.recommended.rules,
            ...nextPlugin.configs['core-web-vitals'].rules,
        },
    },

    // React configuration
    {
        files: ['**/*.{jsx,tsx}'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'module',
            globals: {
                ...globals.browser,
                ...globals.es2022,
            },
            parserOptions: {
                ecmaFeatures: {
                    jsx: true,
                },
            },
        },
        plugins: {
            react,
            'react-hooks': reactHooks,
            'react-refresh': reactRefresh,
        },
        settings: {
            react: {
                version: 'detect',
            },
        },
        rules: {
            // React rules
            'react/react-in-jsx-scope': 'off',
            'react/prop-types': 'off',
            'react/display-name': 'warn',
            'react/jsx-key': 'error',
            'react/jsx-no-duplicate-props': 'error',
            'react/jsx-no-undef': 'error',
            'react/jsx-uses-vars': 'error',
            'react/no-children-prop': 'error',
            'react/no-danger-with-children': 'error',
            'react/no-deprecated': 'warn',
            'react/no-direct-mutation-state': 'error',
            'react/no-find-dom-node': 'error',
            'react/no-is-mounted': 'error',
            'react/no-render-return-value': 'error',
            'react/no-string-refs': 'error',
            'react/no-unescaped-entities': 'off',
            'react/no-unknown-property': [
                'error',
                {
                    ignore: [
                        // Three.js properties
                        'intensity',
                        'position',
                        'rotation',
                        'castShadow',
                        'receiveShadow',
                        'shadow-mapSize-width',
                        'shadow-mapSize-height',
                        'shadow-mapSize',
                        'angle',
                        'penumbra',
                        'decay',
                        'distance',
                        'args',
                        'attach',
                        'transparent',
                        'opacity',
                        'blending',
                        'side',
                        'roughness',
                        'metalness',
                        'emissive',
                        'emissiveIntensity',
                        'map',
                        'normalMap',
                        'displacementMap',
                        'color',
                        'transmission',
                        'thickness',
                        'geometry',
                        'material',
                        'vertexColors',
                        'sizeAttenuation',
                        'depthWrite',
                        'count',
                        'itemSize',
                        'array',
                        'object',
                        'dispose',
                        'fog',
                        'wireframe',
                        'flatShading',
                        'visible',
                        'frustumCulled',
                        'vertexShader',
                        'fragmentShader',
                        'uniforms',
                    ],
                },
            ],
            'react/require-render-return': 'error',

            // Performance: Detect layout thrashing patterns (forced synchronous layout)
            // These patterns cause the 265ms delays seen in production chunks
            'no-restricted-syntax': [
                'warn',
                {
                    selector: 'CallExpression[callee.object.name=/(offsetWidth|offsetHeight|offsetTop|offsetLeft|clientWidth|clientHeight|scrollWidth|scrollHeight|scrollTop|scrollLeft|getBoundingClientRect|getComputedStyle)/]',
                    message: 'Direct DOM geometry access can cause forced synchronous layout (layout thrashing). Use domBatch.measure() from @/lib/performance/domBatch instead.',
                },
            ],

            // React Hooks
            ...reactHooks.configs.recommended.rules,
            'react-hooks/exhaustive-deps': 'off',
            'react-hooks/set-state-in-effect': 'off',
            'react-hooks/purity': 'off',
            'react-hooks/refs': 'off',
            'react-hooks/incompatible-library': 'off',
            'react-hooks/preserve-manual-memoization': 'off',
            'react-hooks/immutability': 'off',
            'react-hooks/static-components': 'off',

            // React Refresh
            'react-refresh/only-export-components': 'off',
        },
    },

    // Configuration files and scripts
    {
        files: [
            'vite.config.{js,ts}',
            'vitest.config.{js,ts}',
            'tailwind.config.js',
            'postcss.config.js',
            'eslint.config.js',
            '**/*.config.{js,ts,mjs,cjs}',
            'scripts/**/*.{js,ts,mjs,cjs}',
        ],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'module',
            globals: {
                ...globals.node,
                ...globals.es2022,
            },
        },
        rules: {
            'no-console': 'off',
            'no-unused-vars': 'off',
            '@typescript-eslint/no-explicit-any': 'off',
        },
    },

    // Design-system anti-drift boundaries for app/feature layers
    {
        files: ['src/features/**/*.{ts,tsx,js,jsx}', 'src/app/**/*.{ts,tsx,js,jsx}'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    patterns: [
                        {
                            group: [
                                '@/design-system/components/*',
                                '@/design-system/components/*/*',
                                '@/design-system/primitives/*',
                                '@/design-system/primitives/*/*',
                                '@/design-system/a11y/*',
                                '@/design-system/a11y/*/*',
                                '@/design-system/motion/*',
                                '@/design-system/motion/*/*',
                            ],
                            message:
                                'Import from @/design-system barrel to prevent primitive drift and deep-coupling.',
                        },
                    ],
                },
            ],
        },
    },

    // Server-side files
    {
        files: ['server/**/*.js'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'module',
            globals: {
                ...globals.node,
                ...globals.es2022,
            },
        },
        rules: {
            'no-console': 'off',
        },
    },

    // Test files
    {
        files: [
            '**/*.test.{js,jsx,ts,tsx}',
            '**/*.spec.{js,jsx,ts,tsx}',
            '**/__tests__/**/*.{js,jsx,ts,tsx}',
            'src/test/**/*.{js,ts}',
        ],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'module',
            parser: tsparser,
            parserOptions: {
                ecmaFeatures: {
                    jsx: true,
                },
                project: null,
            },
            globals: {
                ...globals.browser,
                ...globals.es2022,
                ...globals.node,
                ...globals.jest,
                describe: 'readonly',
                it: 'readonly',
                test: 'readonly',
                expect: 'readonly',
                beforeEach: 'readonly',
                afterEach: 'readonly',
                beforeAll: 'readonly',
                afterAll: 'readonly',
                vi: 'readonly',
            },
        },
        plugins: {
            '@typescript-eslint': tseslint,
        },
        rules: {
            'no-console': 'off',
            '@typescript-eslint/no-explicit-any': 'off',
            '@typescript-eslint/no-non-null-assertion': 'off',
            'no-unused-vars': 'off',
            '@typescript-eslint/no-unused-vars': 'off',
        },
    },

    // Storybook files
    {
        files: ['**/*.stories.{js,jsx,ts,tsx}', '.storybook/**/*.{js,ts}'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'module',
            parser: tsparser,
            parserOptions: {
                ecmaFeatures: {
                    jsx: true,
                },
                project: null,
            },
            globals: {
                ...globals.browser,
                ...globals.es2022,
                ...globals.node,
            },
        },
        plugins: {
            '@typescript-eslint': tseslint,
        },
        rules: {
            'no-console': 'off',
            '@typescript-eslint/no-explicit-any': 'off',
            'react-refresh/only-export-components': 'off',
            'no-unused-vars': 'off',
            '@typescript-eslint/no-unused-vars': 'off',
        },
    },

    // General code quality rules
    {
        files: ['**/*.{js,jsx,ts,tsx}'],
        rules: {
            'no-console': 'off',
            'no-debugger': 'error',
            'no-alert': 'warn',
            'no-var': 'error',
            'prefer-const': 'error',
            'no-duplicate-imports': 'error',
            semi: ['error', 'always'],
            quotes: ['warn', 'single', { avoidEscape: true }],
            'jsx-quotes': ['warn', 'prefer-double'],
            'comma-dangle': ['warn', 'only-multiline'],
            'no-eval': 'error',
            'no-implied-eval': 'error',
            'no-new-func': 'error',
            'no-script-url': 'error',
        },
    },

    // Admin pages & theme editor - alert/confirm are legitimate UI patterns here
    {
        files: ['src/components/admin/**/*.{ts,tsx}', 'src/components/theme-editor/**/*.{ts,tsx}'],
        rules: {
            'no-alert': 'off',
            '@typescript-eslint/no-explicit-any': 'off',
            '@next/next/no-img-element': 'off',
        },
    },

    // Disable problematic rules for specific files
    {
        files: [
            'src/utils/**/*.{ts,tsx}',
            'src/components/ErrorBoundary.tsx',
            'src/components/Phase6Integration.tsx',
            'src/components/3d/**/*.{js,jsx,ts,tsx}',
            'src/hooks/useReducedMotion.ts',
            'src/hooks/useViewTransitions.ts',
        ],
        rules: {
            'no-alert': 'off',
            'no-unused-vars': 'off',
            '@typescript-eslint/no-unused-vars': 'off',
            '@typescript-eslint/no-explicit-any': 'off',
            'react-refresh/only-export-components': 'off',
        },
    },

    // Files that legitimately export non-components alongside components
    {
        files: [
            'src/contexts/**/*.{ts,tsx}',
            'src/components/LuxuryImage.tsx',
            'src/components/MedicalCursor.tsx',
            'src/components/PhotoEffects.tsx',
            'src/store/**/*.{ts,tsx}',
        ],
        rules: {
            'react-refresh/only-export-components': 'off',
        },
    },
];
