/**
 * @file src/design-system/tokens/index.ts
 * @description Public barrel for all AMC design tokens.
 * Import from `@/design-system/tokens` or `@/design-system`.
 */

export type {
    BrandColourKey,
    SemanticColourKey,
    TokenKey,
    AnimationTokenKey,
    LayoutTokenKey,
    TokenEntry,
    TokenRecord,
    ThemeBundleName,
    ThemeTokenCategory,
    ThemeTokenEntry,
    ThemeTokenMap,
    ThemeBundle,
} from './types';

// ─── JSON token objects (typed as const) ─────────────────────────────────────
// These are the single source of runtime token values. CSS variables are
// generated from these by scripts/tokens/generate-css-vars.ts

export { default as brandTokens } from './brand.tokens.json';
export { default as typographyTokens } from './typography.tokens.json';
export { default as animationTokens } from './animation.tokens.json';
export { default as layoutTokens } from './layout.tokens.json';

// ─── Step 3 theme bundles ───────────────────────────────────────────────────
export { lightTheme, darkTheme, highContrastTheme, themeBundles, getThemeBundle } from './themes';
