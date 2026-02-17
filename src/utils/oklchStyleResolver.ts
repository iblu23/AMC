/**
 * OKLCH Style Resolver
 *
 * Generates CSS Custom Properties from OKLCH color values and theme configuration.
 * Replaces legacy HSL static helpers with dynamic token-based injection.
 *
 * Features:
 * - OKLCH to CSS conversion with proper color space math
 * - Multi-layer shadow stack generation (luxury elevation)
 * - CSS Custom Properties injection into iframe head
 * - Real-time token sync via BroadcastChannel
 */

import type { ThemeConfig, HSLColor } from '@/types/theme';
import { hslToOKLCH, oklchToCSS, type OKLCHColor } from '@/utils/designTokenSync';
import type { SiteManifest, LuxuryToneConfig } from '@/data/siteMapHierarchy';

// ─── Shadow Layer Types ────────────────────────────────────────────────────────

export interface ShadowLayer {
    x: number;
    y: number;
    blur: number;
    spread: number;
    color: OKLCHColor;
    inset?: boolean;
}

export interface ShadowStack {
    layers: ShadowLayer[];
}

// ─── Default Shadow Presets for Medical Equipment Cards ────────────────────────

export const SHADOW_PRESETS = {
    medical: {
        layers: [
            { x: 0, y: 1, blur: 2, spread: 0, color: { l: 0, c: 0, h: 0, a: 0.05 } },
            { x: 0, y: 4, blur: 8, spread: -1, color: { l: 0, c: 0, h: 0, a: 0.08 } },
            { x: 0, y: 10, blur: 20, spread: -3, color: { l: 0, c: 0, h: 0, a: 0.1 } },
            { x: 0, y: 20, blur: 40, spread: -5, color: { l: 0, c: 0, h: 0, a: 0.08 } },
        ],
    },
    elevated: {
        layers: [
            { x: 0, y: 2, blur: 4, spread: 0, color: { l: 0, c: 0, h: 0, a: 0.04 } },
            { x: 0, y: 8, blur: 16, spread: -2, color: { l: 0, c: 0, h: 0, a: 0.06 } },
            { x: 0, y: 16, blur: 32, spread: -4, color: { l: 0, c: 0, h: 0, a: 0.08 } },
        ],
    },
    glass: {
        layers: [
            { x: 0, y: 1, blur: 3, spread: 0, color: { l: 1, c: 0, h: 0, a: 0.1 }, inset: true },
            { x: 0, y: 4, blur: 12, spread: -2, color: { l: 0, c: 0, h: 0, a: 0.1 } },
        ],
    },
    glow: {
        layers: [
            { x: 0, y: 0, blur: 8, spread: 0, color: { l: 0.7, c: 0.15, h: 280, a: 0.3 } },
            { x: 0, y: 0, blur: 20, spread: 0, color: { l: 0.7, c: 0.1, h: 280, a: 0.2 } },
        ],
    },
};

// ─── Shadow Stack CSS Generation ───────────────────────────────────────────────

export function generateShadowStackCSS(stack: ShadowStack): string {
    if (!stack.layers || stack.layers.length === 0) return 'none';

    return stack.layers
        .map((layer) => {
            const inset = layer.inset ? 'inset ' : '';
            const color = oklchToCSS(layer.color);
            return `${inset}${layer.x}px ${layer.y}px ${layer.blur}px ${layer.spread}px ${color}`;
        })
        .join(', ');
}

export function generateShadowStackFromLayers(layers: ShadowLayer[]): string {
    return generateShadowStackCSS({ layers });
}

// ─── HSL to OKLCH CSS Helpers ──────────────────────────────────────────────────

export function hslToOKLCHCSS(hsl: HSLColor): string {
    const oklch = hslToOKLCH(hsl);
    return oklchToCSS(oklch);
}

export function hslToOKLCHCSSAlpha(hsl: HSLColor, alpha: number): string {
    const oklch = hslToOKLCH(hsl);
    return oklchToCSS({ ...oklch, a: alpha });
}

// ─── Global Token Generation ───────────────────────────────────────────────────

export interface GlobalTokens {
    // Core palette
    '--medical-primary': string;
    '--medical-primary-dark': string;
    '--medical-primary-light': string;
    '--medical-bg': string;
    '--medical-bg-subtle': string;
    '--medical-fg': string;
    '--medical-fg-muted': string;

    // Card system
    '--card-bg': string;
    '--card-bg-elevated': string;
    '--card-border': string;
    '--card-border-glow': string;
    '--card-radius': string;
    '--card-shadow': string;
    '--card-shadow-medical': string;
    '--card-shadow-elevated': string;

    // Glass effects
    '--glass-bg': string;
    '--glass-blur': string;
    '--glass-border': string;
    '--glass-saturation': string;

    // Typography
    '--text-hero-headline': string;
    '--text-section-headline': string;
    '--text-card-title': string;
    '--text-body': string;
    '--text-muted': string;

    // Shadows
    '--shadow-hero-headline': string;
    '--shadow-cta-primary': string;

    // Interactive
    '--focus-ring': string;
    '--focus-ring-offset': string;

    // Spacing (derived)
    '--section-padding': string;
    '--section-gap': string;

    // Glow effects
    '--glow-primary': string;
    '--glow-intensity': string;

    [key: string]: string;
}

export function generateGlobalTokens(theme: ThemeConfig, spacingMultiplier = 1.0): GlobalTokens {
    const primary = theme.colors.primary;
    const bg = theme.colors.background;
    const fg = theme.colors.foreground;
    const glass = theme.surfaces.glassmorphism;
    const cards = theme.components.cards;

    // Generate multi-layer shadow stack for medical cards
    const medicalShadow = generateShadowStackCSS({
        layers: [
            { x: 0, y: 1, blur: 2, spread: 0, color: { l: 0, c: 0, h: 0, a: 0.04 } },
            {
                x: 0,
                y: 4,
                blur: cards.barrierShadow.blur / 2,
                spread: -1,
                color: { l: 0, c: 0, h: primary.h, a: 0.06 },
            },
            {
                x: 0,
                y: 8,
                blur: cards.barrierShadow.blur,
                spread: -2,
                color: { l: 0, c: 0, h: primary.h, a: 0.08 },
            },
            {
                x: 0,
                y: 16,
                blur: cards.barrierShadow.blur * 1.5,
                spread: -4,
                color: { l: 0, c: 0, h: primary.h, a: 0.06 },
            },
        ],
    });

    // Generate glow shadow for card borders
    const primaryOKLCH = hslToOKLCH(primary);
    const glowShadow = generateShadowStackCSS({
        layers: [
            { x: 0, y: 0, blur: 8, spread: 0, color: { ...primaryOKLCH, l: 0.8, a: 0.15 } },
            { x: 0, y: 0, blur: 16, spread: 0, color: { ...primaryOKLCH, l: 0.7, a: 0.1 } },
        ],
    });

    return {
        // Core palette (OKLCH)
        '--medical-primary': hslToOKLCHCSS(primary),
        '--medical-primary-dark': hslToOKLCHCSS({ ...primary, l: Math.max(10, primary.l - 20) }),
        '--medical-primary-light': hslToOKLCHCSS({ ...primary, l: Math.min(95, primary.l + 20) }),
        '--medical-bg': hslToOKLCHCSS(bg),
        '--medical-bg-subtle': hslToOKLCHCSSAlpha(bg, 0.8),
        '--medical-fg': hslToOKLCHCSS(fg),
        '--medical-fg-muted': hslToOKLCHCSSAlpha(fg, 0.7),

        // Card system
        '--card-bg': hslToOKLCHCSSAlpha(cards.background, cards.backgroundOpacity),
        '--card-bg-elevated': hslToOKLCHCSSAlpha(
            cards.background,
            Math.min(1, cards.backgroundOpacity + 0.1)
        ),
        '--card-border': hslToOKLCHCSS(cards.borderColor),
        '--card-border-glow': hslToOKLCHCSSAlpha(cards.borderGlowColor, 0.3),
        '--card-radius': `${12}px`,
        '--card-shadow': `0 4px 6px -1px ${hslToOKLCHCSSAlpha({ h: 0, s: 0, l: 0 }, 0.1)}`,
        '--card-shadow-medical': medicalShadow,
        '--card-shadow-elevated': generateShadowStackCSS(SHADOW_PRESETS.elevated),

        // Glass effects
        '--glass-bg': hslToOKLCHCSSAlpha(glass.color, glass.opacity),
        '--glass-blur': `blur(${glass.blur}px)`,
        '--glass-border': `rgba(255, 255, 255, ${glass.borderOpacity})`,
        '--glass-saturation': `saturate(${glass.saturation})`,

        // Typography
        '--text-hero-headline': hslToOKLCHCSS(theme.typography.headingColor),
        '--text-section-headline': hslToOKLCHCSS(theme.typography.headingColor),
        '--text-card-title': hslToOKLCHCSS(cards.text),
        '--text-body': hslToOKLCHCSS(theme.typography.bodyColor),
        '--text-muted': hslToOKLCHCSSAlpha(theme.typography.bodyColor, 0.7),

        // Shadows
        '--shadow-hero-headline': theme.typography.barrierEffect.enabled
            ? `0 2px ${theme.typography.barrierEffect.intensity * 8}px ${hslToOKLCHCSSAlpha(theme.typography.barrierEffect.color, 0.5)}`
            : 'none',
        '--shadow-cta-primary': `0 4px 14px ${hslToOKLCHCSSAlpha(primary, 0.3)}`,

        // Interactive
        '--focus-ring': hslToOKLCHCSSAlpha(theme.stateful.focus.ringColor, 0.5),
        '--focus-ring-offset': '2px',

        // Spacing (multiplied by spacing control)
        '--section-padding': `${4 * spacingMultiplier}rem`,
        '--section-gap': `${2 * spacingMultiplier}rem`,
        '--section-spacing-multiplier': String(spacingMultiplier),

        // Glow effects
        '--glow-primary': glowShadow,
        '--glow-intensity': '1',
    };
}

// ─── Extended Token Generation (Page/Section Specific) ─────────────────────────

export function generateExtendedTokens(
    theme: ThemeConfig,
    spacingMultiplier = 1.0
): Record<string, string> {
    const primary = theme.colors.primary;
    const accent = theme.colors.accent;
    const secondary = theme.colors.secondary;
    const semantic = theme.semantic;
    const glass = theme.surfaces.glassmorphism;
    const extPalette = theme.extendedPalette;

    const tokens: Record<string, string> = {
        // Icon tokens
        '--icon-primary': hslToOKLCHCSS(primary),
        '--icon-accent': hslToOKLCHCSS(accent),
        '--icon-category': hslToOKLCHCSS(primary),
        '--icon-glow': `drop-shadow(0 0 8px ${hslToOKLCHCSSAlpha(primary, 0.4)})`,
        '--icon-glow-accent': `drop-shadow(0 0 8px ${hslToOKLCHCSSAlpha(accent, 0.4)})`,
        '--icon-category-glow': `drop-shadow(0 0 6px ${hslToOKLCHCSSAlpha(primary, 0.3)})`,
        '--icon-category-bg': hslToOKLCHCSSAlpha(primary, 0.1),

        // Badge tokens
        '--badge-bg-success': hslToOKLCHCSSAlpha(semantic.success, 0.15),
        '--badge-text-success': hslToOKLCHCSS(semantic.success),
        '--badge-border-success': hslToOKLCHCSSAlpha(semantic.success, 0.3),
        '--badge-bg-info': hslToOKLCHCSSAlpha(semantic.info, 0.15),
        '--badge-text-info': hslToOKLCHCSS(semantic.info),
        '--badge-price-bg': hslToOKLCHCSSAlpha(primary, 0.1),
        '--badge-price-text': hslToOKLCHCSS(primary),
        '--badge-price-glow': `0 0 12px ${hslToOKLCHCSSAlpha(primary, 0.2)}`,
        '--badge-radius': '9999px',
        '--badge-date-bg': hslToOKLCHCSSAlpha(theme.colors.muted, 0.5),
        '--badge-date-text': hslToOKLCHCSS(theme.colors.mutedForeground),

        // Button tokens
        '--btn-filter-bg': hslToOKLCHCSSAlpha(theme.colors.muted, 0.5),
        '--btn-filter-text': hslToOKLCHCSS(theme.colors.mutedForeground),
        '--btn-filter-border': hslToOKLCHCSSAlpha(theme.colors.border, 0.5),
        '--btn-filter-bg-active': hslToOKLCHCSS(primary),
        '--btn-filter-text-active': hslToOKLCHCSS(theme.colors.primaryForeground),
        '--btn-filter-glow-active': `0 0 16px ${hslToOKLCHCSSAlpha(primary, 0.4)}`,
        '--bg-cta-primary': hslToOKLCHCSS(primary),
        '--text-cta-primary': hslToOKLCHCSS(theme.colors.primaryForeground),
        '--radius-cta': '9999px',
        '--btn-submit-bg': hslToOKLCHCSS(primary),
        '--btn-submit-text': hslToOKLCHCSS(theme.colors.primaryForeground),
        '--btn-submit-shadow': `0 4px 14px ${hslToOKLCHCSSAlpha(primary, 0.3)}`,

        // Table tokens
        '--table-header-bg': hslToOKLCHCSSAlpha(theme.colors.muted, 0.5),
        '--table-header-text': hslToOKLCHCSS(theme.colors.foreground),
        '--table-row-bg': 'transparent',
        '--table-row-bg-hover': hslToOKLCHCSSAlpha(primary, 0.05),
        '--table-row-glow-hover': `inset 0 0 20px ${hslToOKLCHCSSAlpha(primary, 0.05)}`,
        '--table-border': hslToOKLCHCSSAlpha(theme.colors.border, 0.5),
        '--text-price': hslToOKLCHCSS(primary),
        '--typo-price-weight': '600',

        // Form tokens
        '--input-bg': hslToOKLCHCSSAlpha(theme.colors.background, 0.8),
        '--input-border': hslToOKLCHCSS(theme.colors.border),
        '--input-text': hslToOKLCHCSS(theme.colors.foreground),
        '--input-border-focus': hslToOKLCHCSS(primary),
        '--input-glow-focus': `0 0 0 3px ${hslToOKLCHCSSAlpha(primary, 0.2)}`,

        // Surface tokens
        '--surface-blur': `blur(${theme.surfaces.glassmorphism.blur}px)`,
        '--surface-bg': hslToOKLCHCSSAlpha(
            theme.surfaces.glassmorphism.color,
            theme.surfaces.glassmorphism.opacity
        ),
        '--section-bg': hslToOKLCHCSSAlpha(theme.colors.background, 0.95),

        // Image tokens
        '--image-radius': '12px',
        '--image-shadow': `0 4px 12px ${hslToOKLCHCSSAlpha({ h: 0, s: 0, l: 0 }, 0.15)}`,
        '--image-shadow-gallery': `0 8px 24px ${hslToOKLCHCSSAlpha({ h: 0, s: 0, l: 0 }, 0.2)}`,

        // Overlay tokens
        '--overlay-bg': hslToOKLCHCSSAlpha({ h: 0, s: 0, l: 0 }, 0.6),
        '--overlay-blur': `blur(${theme.surfaces.glassmorphism.blur / 2}px)`,

        // Tab tokens
        '--tab-bg': hslToOKLCHCSSAlpha(theme.colors.muted, 0.3),
        '--tab-text': hslToOKLCHCSS(theme.colors.mutedForeground),
        '--tab-border': hslToOKLCHCSSAlpha(theme.colors.border, 0.3),

        // Accordion tokens
        '--accordion-bg': hslToOKLCHCSSAlpha(theme.colors.card, 0.5),
        '--accordion-border': hslToOKLCHCSSAlpha(theme.colors.border, 0.3),

        // Social tokens
        '--social-bg': hslToOKLCHCSSAlpha(theme.colors.muted, 0.5),
        '--social-icon': hslToOKLCHCSS(theme.colors.foreground),
        '--social-shadow': `0 2px 8px ${hslToOKLCHCSSAlpha({ h: 0, s: 0, l: 0 }, 0.1)}`,

        // Contact tokens
        '--card-bg-contact': hslToOKLCHCSSAlpha(theme.colors.card, 0.9),
        '--card-border-contact': hslToOKLCHCSS(theme.colors.border),
        '--icon-contact': hslToOKLCHCSS(primary),

        // Booking tokens
        '--card-bg-booking': hslToOKLCHCSSAlpha(theme.colors.card, 0.95),
        '--card-shadow-booking': generateShadowStackCSS(SHADOW_PRESETS.medical),
        '--card-radius-lg': '16px',
        '--slot-bg': hslToOKLCHCSSAlpha(theme.colors.muted, 0.3),
        '--slot-border': hslToOKLCHCSSAlpha(theme.colors.border, 0.5),
        '--slot-text': hslToOKLCHCSS(theme.colors.foreground),
        '--slot-bg-selected': hslToOKLCHCSSAlpha(primary, 0.15),
        '--slot-border-selected': hslToOKLCHCSS(primary),
        '--slot-glow-selected': `0 0 12px ${hslToOKLCHCSSAlpha(primary, 0.3)}`,

        // News tokens
        '--text-news-title': hslToOKLCHCSS(theme.typography.headingColor),

        // Photo tokens
        '--photo-glow': `0 0 20px ${hslToOKLCHCSSAlpha(primary, 0.15)}`,
        '--border-accent': hslToOKLCHCSSAlpha(primary, 0.3),

        // Soft variants
        '--card-bg-soft': hslToOKLCHCSSAlpha(theme.colors.card, 0.7),
        '--card-border-soft': hslToOKLCHCSSAlpha(theme.colors.border, 0.3),
        '--card-shadow-soft': `0 2px 8px ${hslToOKLCHCSSAlpha({ h: 0, s: 0, l: 0 }, 0.08)}`,

        // Typography weights
        '--typo-card-title-weight': '600',
        '--typo-hero-headline-size': '3.5rem',
        '--typo-section-headline-size': '2.5rem',

        // Liquid Clinical tokens
        '--lc-panel-bg': hslToOKLCHCSSAlpha(theme.colors.card, 0.95),
        '--lc-panel-shadow': generateShadowStackCSS(SHADOW_PRESETS.elevated),
        '--lc-panel-radius': '1.25rem',
        '--lc-panel-padding': '1.5rem 2rem',
        '--lc-grid-gap': '2rem',
        '--lc-shell-size': '5.5rem',
        '--lc-shell-radius': '1.15rem',
        '--lc-shell-shadow': `0 4px 16px -2px ${hslToOKLCHCSSAlpha(primary, 0.12)}, 0 1px 3px ${hslToOKLCHCSSAlpha(primary, 0.08)}`,
        '--lc-shell-shadow-hover': `0 8px 32px -4px ${hslToOKLCHCSSAlpha(primary, 0.25)}, 0 4px 12px ${hslToOKLCHCSSAlpha(accent, 0.15)}`,
        '--lc-frost-bg': 'rgba(255, 255, 255, 0.88)',
        '--lc-frost-blur': `blur(${glass.blur}px) saturate(${glass.saturation})`,
        '--lc-frost-border': `rgba(255, 255, 255, ${glass.borderOpacity})`,
        '--lc-core-shadow': `drop-shadow(0 1px 2px ${hslToOKLCHCSSAlpha({ h: 0, s: 0, l: 0 }, 0.08)})`,
        '--lc-core-shadow-hover': `drop-shadow(0 2px 6px ${hslToOKLCHCSSAlpha(primary, 0.2)}) drop-shadow(0 0 12px ${hslToOKLCHCSSAlpha(theme.colors.warm, 0.1)})`,
        '--lc-core-size': '60%',
        '--lc-aura-gradient': `radial-gradient(ellipse at 30% 40%, ${hslToOKLCHCSSAlpha(primary, 0.25)} 0%, ${hslToOKLCHCSSAlpha(accent, 0.15)} 40%, ${hslToOKLCHCSSAlpha(theme.colors.warm, 0.2)} 70%, transparent 100%)`,
        '--lc-aura-blur': 'blur(18px)',
        '--lc-aura-opacity-hover': '1',
        '--lc-conic-opacity': '0.5',
        '--lc-morph-gradient': `linear-gradient(135deg, ${hslToOKLCHCSSAlpha(primary, 0.08)} 0%, transparent 40%, ${hslToOKLCHCSSAlpha(theme.colors.warm, 0.06)} 70%, ${hslToOKLCHCSSAlpha(accent, 0.1)} 100%)`,
        '--lc-morph-opacity-hover': '1',
        '--lc-tooltip-bg': 'rgba(255, 255, 255, 0.92)',
        '--lc-tooltip-blur': `blur(${Math.round(glass.blur * 1.5)}px) saturate(1.5)`,
        '--lc-tooltip-border': hslToOKLCHCSSAlpha(primary, 0.2),
        '--lc-tooltip-shadow': `0 12px 40px -8px ${hslToOKLCHCSSAlpha({ h: 0, s: 0, l: 0 }, 0.15)}`,
        '--lc-tooltip-text': hslToOKLCHCSS(primary),
        '--lc-tooltip-size': '0.875rem',
        '--lc-ghost-border': hslToOKLCHCSSAlpha(primary, 0.3),

        // Decorative line colors (independent from CTA buttons)
        '--line-color-1-hex': hslToOKLCHCSS(theme.decorativeLines?.color1 || primary),
        '--line-color-2-hex': hslToOKLCHCSS(theme.decorativeLines?.color2 || accent),

        // Gradient glow effect for home page objects
        '--glow-color-1-hex': hslToOKLCHCSS(theme.gradientGlow?.color1 || primary),
        '--glow-color-2-hex': hslToOKLCHCSS(theme.gradientGlow?.color2 || secondary),
        '--glow-opacity': String(theme.gradientGlow?.opacity ?? 0.35),
        '--glow-blur': `${theme.gradientGlow?.blur ?? 32}px`,
        '--glow-spread': `${theme.gradientGlow?.spread ?? 8}px`,

        // Hero Glass Panel layout settings
        '--glass-radius': `${theme.heroGlassPanel?.radius ?? 20}px`,
        '--glass-panel-max-width': `${theme.heroGlassPanel?.maxWidth ?? 1600}px`,
        '--glass-panel-min-height': `${theme.heroGlassPanel?.minHeight ?? 0}px`,
        '--glass-panel-padding': `${theme.heroGlassPanel?.padding ?? 24}px`,

        // Hero Layout dimensions (carousel, LC panel, text containers)
        '--carousel-max-width': `${theme.heroLayout?.carouselMaxWidth ?? 1024}px`,
        '--carousel-aspect-ratio': theme.heroLayout?.carouselAspectRatio ?? '16/7',
        '--lc-panel-max-width': `${theme.heroLayout?.lcPanelMaxWidth ?? 1024}px`,
        '--lc-panel-min-height': `${theme.heroLayout?.lcPanelMinHeight ?? 0}px`,
        '--hero-headline-max-width': `${theme.heroLayout?.headlineMaxWidth ?? 900}px`,
        '--hero-description-max-width': `${theme.heroLayout?.descriptionMaxWidth ?? 800}px`,

        // Hero Layout absolute positioning (Free-Move mode)
        ...(theme.heroLayout?.glassPanelPosition && {
            '--glass-panel-position-x': `${theme.heroLayout.glassPanelPosition.x}px`,
            '--glass-panel-position-y': `${theme.heroLayout.glassPanelPosition.y}px`,
            '--glass-panel-position-width': `${theme.heroLayout.glassPanelPosition.width}px`,
            '--glass-panel-position-height': `${theme.heroLayout.glassPanelPosition.height}px`,
        }),
        ...(theme.heroLayout?.carouselPosition && {
            '--carousel-position-x': `${theme.heroLayout.carouselPosition.x}px`,
            '--carousel-position-y': `${theme.heroLayout.carouselPosition.y}px`,
            '--carousel-position-width': `${theme.heroLayout.carouselPosition.width}px`,
            '--carousel-position-height': `${theme.heroLayout.carouselPosition.height}px`,
        }),
        ...(theme.heroLayout?.lcPanelPosition && {
            '--lc-panel-position-x': `${theme.heroLayout.lcPanelPosition.x}px`,
            '--lc-panel-position-y': `${theme.heroLayout.lcPanelPosition.y}px`,
            '--lc-panel-position-width': `${theme.heroLayout.lcPanelPosition.width}px`,
            '--lc-panel-position-height': `${theme.heroLayout.lcPanelPosition.height}px`,
        }),

        // Section spacing tokens (scaled by multiplier)
        '--section-spacing-hero-team': `${2.5 * spacingMultiplier}rem`,
        '--section-spacing-team-lc': `${2.5 * spacingMultiplier}rem`,
        '--section-spacing-sections': `${4 * spacingMultiplier}rem`,
        '--section-gap-hero-gallery': `${1 * spacingMultiplier}rem`,
        '--section-gap-gallery-procedures': `${0 * spacingMultiplier}rem`,
        '--section-gap-procedures-news': `${0 * spacingMultiplier}rem`,
        '--section-gap-news-partners': `${4 * spacingMultiplier}rem`,
    };

    // Add comprehensive beige palette tokens if extendedPalette exists
    if (extPalette) {
        tokens['--beige-richest'] = hslToOKLCHCSS(extPalette.beigeRichest);
        tokens['--beige-rich'] = hslToOKLCHCSS(extPalette.beigeRich);
        tokens['--beige-medium'] = hslToOKLCHCSS(extPalette.beigeMedium);
        tokens['--beige-light'] = hslToOKLCHCSS(extPalette.beigeLight);
        tokens['--beige-lightest'] = hslToOKLCHCSS(extPalette.beigeLightest);
        tokens['--beige-pearl'] = hslToOKLCHCSS(extPalette.beigePearl);
        tokens['--beige-iris'] = hslToOKLCHCSS(extPalette.beigeIris);
        tokens['--beige-cashmere'] = hslToOKLCHCSS(extPalette.beigeCashmere);
        tokens['--beige-plum'] = hslToOKLCHCSS(extPalette.beigePlum);
        tokens['--beige-orchid'] = hslToOKLCHCSS(extPalette.beigeOrchid);
        tokens['--beige-deep'] = hslToOKLCHCSS(extPalette.beigeDeep);
        tokens['--beige-dark'] = hslToOKLCHCSS(extPalette.beigeDark);
        tokens['--beige-ebony'] = hslToOKLCHCSS(extPalette.beigeEbony);

        // Beige with opacity variants for backgrounds
        tokens['--beige-richest-alpha'] = hslToOKLCHCSSAlpha(extPalette.beigeRichest, 0.85);
        tokens['--beige-light-alpha'] = hslToOKLCHCSSAlpha(extPalette.beigeLight, 0.5);
        tokens['--beige-lightest-alpha'] = hslToOKLCHCSSAlpha(extPalette.beigeLightest, 0.7);
        tokens['--beige-pearl-alpha'] = hslToOKLCHCSSAlpha(extPalette.beigePearl, 0.9);
        tokens['--beige-iris-alpha'] = hslToOKLCHCSSAlpha(extPalette.beigeIris, 0.72);
        tokens['--beige-cashmere-alpha'] = hslToOKLCHCSSAlpha(extPalette.beigeCashmere, 0.65);

        // Bridge color gradients for purple-beige harmony
        tokens['--gradient-purple-beige'] =
            `linear-gradient(135deg, ${hslToOKLCHCSS(primary)} 0%, ${hslToOKLCHCSS(extPalette.beigePlum)} 50%, ${hslToOKLCHCSS(extPalette.beigeRichest)} 100%)`;
        tokens['--gradient-beige-orchid'] =
            `linear-gradient(90deg, ${hslToOKLCHCSS(extPalette.beigeOrchid)} 0%, ${hslToOKLCHCSS(extPalette.beigePearl)} 100%)`;
        tokens['--gradient-iris-cashmere'] =
            `linear-gradient(135deg, ${hslToOKLCHCSS(extPalette.beigeIris)} 0%, ${hslToOKLCHCSS(extPalette.beigeCashmere)} 100%)`;
    }

    return tokens;
}

// ─── CSS Custom Properties Injection ───────────────────────────────────────────

export function generateCSSVariablesString(theme: ThemeConfig, spacingMultiplier = 1.0): string {
    const globalTokens = generateGlobalTokens(theme, spacingMultiplier);
    const extendedTokens = generateExtendedTokens(theme, spacingMultiplier);
    const allTokens = { ...globalTokens, ...extendedTokens };

    const cssLines = Object.entries(allTokens)
        .map(([key, value]) => `  ${key}: ${value};`)
        .join('\n');

    return `:root {\n${cssLines}\n}`;
}

export function injectCSSVariables(
    theme: ThemeConfig,
    target: Document | HTMLIFrameElement,
    spacingMultiplier = 1.0
): void {
    const doc = target instanceof HTMLIFrameElement ? target.contentDocument : target;

    if (!doc) return;

    const styleId = 'amc-design-tokens';
    let styleEl = doc.getElementById(styleId) as HTMLStyleElement | null;

    if (!styleEl) {
        styleEl = doc.createElement('style');
        styleEl.id = styleId;
        doc.head.appendChild(styleEl);
    }

    styleEl.textContent = generateCSSVariablesString(theme, spacingMultiplier);
}

// ─── Luxury Tone Application ───────────────────────────────────────────────────

export function applyLuxuryTone(theme: ThemeConfig, tone: LuxuryToneConfig): ThemeConfig {
    const { colorAdjustments, effectAdjustments } = tone;

    // Apply color adjustments to primary
    const adjustedPrimary: HSLColor = {
        h: (theme.colors.primary.h + colorAdjustments.primaryHueShift + 360) % 360,
        s: Math.max(
            0,
            Math.min(100, theme.colors.primary.s * colorAdjustments.saturationMultiplier)
        ),
        l: Math.max(0, Math.min(100, theme.colors.primary.l + colorAdjustments.lightnessOffset)),
    };

    // Apply effect adjustments
    const adjustedGlass = {
        ...theme.surfaces.glassmorphism,
        blur: theme.surfaces.glassmorphism.blur * effectAdjustments.glassBlurMultiplier,
    };

    const adjustedBarrierShadow = {
        ...theme.components.cards.barrierShadow,
        blur:
            theme.components.cards.barrierShadow.blur * effectAdjustments.shadowIntensityMultiplier,
    };

    return {
        ...theme,
        colors: {
            ...theme.colors,
            primary: adjustedPrimary,
        },
        surfaces: {
            ...theme.surfaces,
            glassmorphism: adjustedGlass,
        },
        components: {
            ...theme.components,
            cards: {
                ...theme.components.cards,
                barrierShadow: adjustedBarrierShadow,
            },
        },
    };
}

// ─── Site Manifest Generation ──────────────────────────────────────────────────

export function generateSiteManifest(
    theme: ThemeConfig,
    pages: SiteManifest['pages'],
    version: string = '1.0.0'
): SiteManifest {
    const globalTokens = generateGlobalTokens(theme);
    const extendedTokens = generateExtendedTokens(theme);

    return {
        version,
        pages,
        globalTokens: { ...globalTokens, ...extendedTokens },
        lastUpdated: new Date().toISOString(),
    };
}

export function exportSiteManifestJSON(
    theme: ThemeConfig,
    pages: SiteManifest['pages'],
    version?: string
): string {
    const manifest = generateSiteManifest(theme, pages, version);
    return JSON.stringify(manifest, null, 2);
}

// ─── BroadcastChannel Integration ──────────────────────────────────────────────

export const THEME_CHANNEL_NAME = 'amc-theme-orchestrator';

export interface ThemeOrchestratorMessage {
    type:
        | 'TOKENS_UPDATE'
        | 'PAGE_NAVIGATE'
        | 'SECTION_FOCUS'
        | 'OBJECT_HIGHLIGHT'
        | 'HUD_UPDATE'
        | 'ELEMENT_CLICKED'
        | 'TEXT_UPDATE';
    payload: any;
    timestamp: number;
    source: 'editor' | 'preview';
}

export function createThemeBroadcastChannel(): BroadcastChannel | null {
    if (typeof BroadcastChannel === 'undefined') return null;
    return new BroadcastChannel(THEME_CHANNEL_NAME);
}

export function broadcastTokensUpdate(channel: BroadcastChannel | null, theme: ThemeConfig): void {
    if (!channel) return;

    const message: ThemeOrchestratorMessage = {
        type: 'TOKENS_UPDATE',
        payload: {
            tokens: { ...generateGlobalTokens(theme), ...generateExtendedTokens(theme) },
            cssString: generateCSSVariablesString(theme),
        },
        timestamp: Date.now(),
        source: 'editor',
    };

    channel.postMessage(message);
}

export function broadcastPageNavigate(
    channel: BroadcastChannel | null,
    pageId: string,
    route: string
): void {
    if (!channel) return;

    const message: ThemeOrchestratorMessage = {
        type: 'PAGE_NAVIGATE',
        payload: { pageId, route },
        timestamp: Date.now(),
        source: 'editor',
    };

    channel.postMessage(message);
}

export function broadcastSectionFocus(
    channel: BroadcastChannel | null,
    pageId: string,
    sectionId: string,
    dataBp: string
): void {
    if (!channel) return;

    const message: ThemeOrchestratorMessage = {
        type: 'SECTION_FOCUS',
        payload: { pageId, sectionId, dataBp },
        timestamp: Date.now(),
        source: 'editor',
    };

    channel.postMessage(message);
}

export interface ObjectHighlightMeta {
    objectName: string;
    objectDescription: string;
    sectionName: string;
    pageName: string;
    hasFont: boolean;
    hasTransform: boolean;
    hasEditableText: boolean;
    editableTextDefault?: string;
    fontRole?: string;
    colorCount: number;
    typoCount: number;
    spacingCount: number;
    effectCount: number;
    totalTokens: number;
}

export function broadcastObjectHighlight(
    channel: BroadcastChannel | null,
    objectId: string,
    cssTargets: string[],
    meta?: ObjectHighlightMeta
): void {
    if (!channel) return;

    const message: ThemeOrchestratorMessage = {
        type: 'OBJECT_HIGHLIGHT',
        payload: { objectId, cssTargets, meta },
        timestamp: Date.now(),
        source: 'editor',
    };

    channel.postMessage(message);
}

export function broadcastTextUpdate(
    channel: BroadcastChannel | null,
    cssTargets: string[],
    textContent: string
): void {
    if (!channel) return;

    const message: ThemeOrchestratorMessage = {
        type: 'TEXT_UPDATE',
        payload: { cssTargets, textContent },
        timestamp: Date.now(),
        source: 'editor',
    };

    channel.postMessage(message);
}

export function broadcastHUDUpdate(
    channel: BroadcastChannel | null,
    values: Record<string, any>
): void {
    if (!channel) return;

    const message: ThemeOrchestratorMessage = {
        type: 'HUD_UPDATE',
        payload: values,
        timestamp: Date.now(),
        source: 'editor',
    };

    channel.postMessage(message);
}
