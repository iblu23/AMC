/**
 * Mobile & UX site-wide defaults, editable via the SEO Command Center admin panel.
 * Persisted as a single JSON blob in `site_settings` under `mobile_ux_config`.
 */

export const MOBILE_UX_CONFIG_KEY = 'mobile_ux_config';

export interface MobileUxBreakpointFontSizes {
    sm: number;
    md: number;
    lg: number;
}

export type LazyLoadPolicy = 'eager' | 'lazy' | 'auto';

export interface MobileUxLazyLoadConfig {
    aboveFold: LazyLoadPolicy;
    belowFold: LazyLoadPolicy;
    hero: LazyLoadPolicy;
}

export interface MobileUxConfig {
    viewportContent: string;
    baseFontSizes: MobileUxBreakpointFontSizes;
    lazyLoad: MobileUxLazyLoadConfig;
    updatedAt?: string;
}

export function createDefaultMobileUxConfig(): MobileUxConfig {
    return {
        viewportContent: 'width=device-width, initial-scale=1',
        baseFontSizes: { sm: 16, md: 16, lg: 16 },
        lazyLoad: { aboveFold: 'eager', belowFold: 'lazy', hero: 'eager' },
    };
}

export function normalizeMobileUxConfig(raw: unknown): MobileUxConfig {
    const defaults = createDefaultMobileUxConfig();
    if (!raw || typeof raw !== 'object') return defaults;
    const r = raw as Record<string, unknown>;

    const bp = r.baseFontSizes as Partial<MobileUxBreakpointFontSizes> | undefined;
    const ll = r.lazyLoad as Partial<MobileUxLazyLoadConfig> | undefined;

    const validLazy = (v: unknown): LazyLoadPolicy =>
        v === 'eager' || v === 'lazy' || v === 'auto' ? v : 'lazy';

    return {
        viewportContent:
            typeof r.viewportContent === 'string' && r.viewportContent.trim()
                ? r.viewportContent.trim()
                : defaults.viewportContent,
        baseFontSizes: {
            sm: typeof bp?.sm === 'number' && bp.sm > 0 ? bp.sm : defaults.baseFontSizes.sm,
            md: typeof bp?.md === 'number' && bp.md > 0 ? bp.md : defaults.baseFontSizes.md,
            lg: typeof bp?.lg === 'number' && bp.lg > 0 ? bp.lg : defaults.baseFontSizes.lg,
        },
        lazyLoad: {
            aboveFold: validLazy(ll?.aboveFold),
            belowFold: validLazy(ll?.belowFold),
            hero: validLazy(ll?.hero),
        },
        updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : undefined,
    };
}
