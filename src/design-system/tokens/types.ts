/**
 * @file src/design-system/tokens/types.ts
 * @description TypeScript types for the AMC design-token layer.
 * These are derived from the JSON token files and DESIGN.md registry.
 */

// ─── Brand Colour Keys ───────────────────────────────────────────────────────

export type BrandColourKey =
    | 'brand-plum-deep'
    | 'brand-plum-dark'
    | 'brand-plum-darker'
    | 'brand-plum-light'
    | 'brand-plum-soft'
    | 'brand-plum-mid-dark'
    | 'brand-champagne'
    | 'brand-champagne-dark'
    | 'brand-champagne-light'
    | 'surface-warm-1'
    | 'surface-warm-2'
    | 'surface-warm-3';

export type SemanticColourKey =
    | 'text-primary'
    | 'text-secondary'
    | 'text-muted'
    | 'text-description'
    | 'text-headline-line2'
    | 'text-wordmark'
    | 'text-cta-primary'
    | 'text-cta-secondary'
    | 'glass-white-10'
    | 'glass-white-20'
    | 'glass-white-42'
    | 'glass-white-48'
    | 'glass-white-92'
    | 'border-glass'
    | 'border-glass-strong'
    | 'border-cta-secondary'
    | 'decorative-dot'
    | 'panel-bg-start'
    | 'panel-bg-mid'
    | 'panel-bg-end'
    | 'panel-bg-fallback-start'
    | 'panel-bg-fallback-mid'
    | 'panel-bg-fallback-end'
    | 'logo-bg'
    | 'logo-border'
    | 'cta-primary-bg'
    | 'cta-primary-border-hover'
    | 'cta-secondary-bg-hover'
    | 'cta-secondary-border-hover';

export type TokenKey = BrandColourKey | SemanticColourKey;

// ─── Animation ───────────────────────────────────────────────────────────────

export type AnimationTokenKey =
    | 'hero-ease'
    | 'glass-shimmer-duration'
    | 'glass-shimmer-timing'
    | 'glass-shimmer-iteration'
    | 'glass-shimmer-bg-size'
    | 'glass-shimmer-opacity'
    | 'panel-mount'
    | 'reveal-stagger'
    | 'reveal-stagger-tablet'
    | 'reveal-duration-scale-tablet';

// ─── Layout ──────────────────────────────────────────────────────────────────

export type LayoutTokenKey =
    | 'panel-border-radius'
    | 'panel-inner-radius'
    | 'panel-border'
    | 'panel-backdrop-filter'
    | 'section-backdrop-filter'
    | 'logo-size-default'
    | 'logo-size-sm'
    | 'logo-border-radius'
    | 'cta-padding-x'
    | 'cta-padding-y'
    | 'cta-border-radius'
    | 'decorative-line-width'
    | 'diamond-size'
    | 'page-intro-height';

// ─── Generic token entry shape ───────────────────────────────────────────────

export interface TokenEntry {
    value: string;
    comment?: string;
    tailwind?: string;
}

export type TokenRecord<K extends string = string> = Record<K, TokenEntry>;

// ─── Step 3 Theme Bundles ───────────────────────────────────────────────────

export type ThemeBundleName = 'light' | 'dark' | 'high-contrast';

export type ThemeTokenCategory =
    | 'spacing'
    | 'colors'
    | 'typography'
    | 'shadows'
    | 'zIndex'
    | 'motion';

export interface ThemeTokenEntry {
    value: string;
    comment?: string;
}

export type ThemeTokenMap = Record<string, ThemeTokenEntry>;

export interface ThemeBundle {
    name: ThemeBundleName;
    categories: Record<ThemeTokenCategory, ThemeTokenMap>;
}
