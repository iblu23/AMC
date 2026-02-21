/** NEXT.JS PREP: [Status: NEEDS_FIX]
 * 'use client' required — uses localStorage, document.documentElement, useLayoutEffect.
 * 
 * BLOCKERS:
 * - localStorage access at module scope (loadThemeFromStorage) → guard with typeof window
 * - document.documentElement.style in injectCSSVariables → guard with typeof window
 * - useLayoutEffect → works in 'use client' components, but logs SSR warning
 * 
 * ACTION: Add 'use client' directive. Wrap in ClientOnly provider in app/layout.tsx.
 * The theme system is 100% client-side — no server rendering needed.
 */
import { createContext, useContext, useLayoutEffect, useState } from 'react';
import type { ThemeConfig } from '@/types/theme';
import { themePresets, getDefaultTheme } from '@/data/themePresets';
import { hslToCssVar, hslToHex, hslToRgb } from '@/utils/themeContrast';

const STORAGE_KEY = 'amc-theme-config';
const ACTIVE_PRESET_KEY = 'amc-active-preset';

interface ThemeConfigContextValue {
    theme: ThemeConfig;
    activePresetId: string;
}

const ThemeConfigContext = createContext<ThemeConfigContextValue | null>(null);

// Bump this when stored themes must be invalidated (e.g. after fixing themeEnforcer bug)
const THEME_STORAGE_VERSION = 5;
const THEME_STORAGE_VERSION_KEY = 'amc-theme-storage-version';

function loadThemeFromStorage(): { theme: ThemeConfig; presetId: string } {
    try {
        // Bust stale localStorage from old themeEnforcer or schema changes
        const storedVersion = Number(localStorage.getItem(THEME_STORAGE_VERSION_KEY) || '0');
        if (storedVersion < THEME_STORAGE_VERSION) {
            console.log(
                `[ThemeConfig] Storage version ${storedVersion} < ${THEME_STORAGE_VERSION}, clearing stale theme`
            );
            localStorage.removeItem(STORAGE_KEY);
            localStorage.removeItem(ACTIVE_PRESET_KEY);
            localStorage.setItem(THEME_STORAGE_VERSION_KEY, String(THEME_STORAGE_VERSION));
            return { theme: getDefaultTheme(), presetId: 'royal-wellness' };
        }

        const stored = localStorage.getItem(STORAGE_KEY);
        const presetId = localStorage.getItem(ACTIVE_PRESET_KEY) || 'royal-wellness';
        if (stored) {
            const parsedTheme = JSON.parse(stored);

            // Validate that stored theme has required color fields
            if (!parsedTheme?.colors?.primary || !parsedTheme?.colors?.background) {
                console.warn('[ThemeConfig] Stored theme is malformed, resetting');
                localStorage.removeItem(STORAGE_KEY);
                return { theme: getDefaultTheme(), presetId: 'royal-wellness' };
            }

            // Version check: if stored theme version differs from current preset version, force update
            const currentPreset = themePresets[presetId as keyof typeof themePresets];
            if (currentPreset && parsedTheme.version !== currentPreset.version) {
                console.log(
                    `[ThemeConfig] Version mismatch (stored: ${parsedTheme.version}, current: ${currentPreset.version}). Resetting to preset.`
                );
                return { theme: currentPreset, presetId };
            }

            return { theme: parsedTheme, presetId };
        }
    } catch {
        // ignore parse errors
    }
    return { theme: getDefaultTheme(), presetId: 'royal-wellness' };
}

function saveThemeToStorage(theme: ThemeConfig, presetId: string) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
        localStorage.setItem(ACTIVE_PRESET_KEY, presetId);
        localStorage.setItem(THEME_STORAGE_VERSION_KEY, String(THEME_STORAGE_VERSION));
    } catch {
        // storage full or unavailable
    }
}

// Inject CSS variables into :root
function injectCSSVariables(theme: ThemeConfig) {
    const root = document.documentElement;
    const s = root.style;

    // Core palette
    s.setProperty('--background', hslToCssVar(theme.colors.background));
    s.setProperty('--foreground', hslToCssVar(theme.colors.foreground));
    s.setProperty('--primary', hslToCssVar(theme.colors.primary));
    s.setProperty('--primary-foreground', hslToCssVar(theme.colors.primaryForeground));
    s.setProperty('--secondary', hslToCssVar(theme.colors.secondary));
    s.setProperty('--secondary-foreground', hslToCssVar(theme.colors.secondaryForeground));
    s.setProperty('--accent', hslToCssVar(theme.colors.accent));
    s.setProperty('--accent-foreground', hslToCssVar(theme.colors.accentForeground));
    s.setProperty('--warm', hslToCssVar(theme.colors.warm));
    s.setProperty('--warm-foreground', hslToCssVar(theme.colors.warmForeground));
    s.setProperty('--muted', hslToCssVar(theme.colors.muted));
    s.setProperty('--muted-foreground', hslToCssVar(theme.colors.mutedForeground));
    s.setProperty('--border', hslToCssVar(theme.colors.border));
    s.setProperty('--card', hslToCssVar(theme.colors.card));
    s.setProperty('--card-foreground', hslToCssVar(theme.colors.cardForeground));

    // Semantic colors
    s.setProperty('--success', hslToCssVar(theme.semantic.success));
    s.setProperty('--success-foreground', hslToCssVar(theme.semantic.successForeground));
    s.setProperty('--warning', hslToCssVar(theme.semantic.warning));
    s.setProperty('--warning-foreground', hslToCssVar(theme.semantic.warningForeground));
    s.setProperty('--error', hslToCssVar(theme.semantic.error));
    s.setProperty('--error-foreground', hslToCssVar(theme.semantic.errorForeground));
    s.setProperty('--info', hslToCssVar(theme.semantic.info));
    s.setProperty('--info-foreground', hslToCssVar(theme.semantic.infoForeground));

    // Surface tokens
    s.setProperty('--surface-base-h', String(theme.surfaces.baseLayer.color.h));
    s.setProperty('--surface-base-s', `${theme.surfaces.baseLayer.color.s}%`);
    s.setProperty('--surface-base-l', `${theme.surfaces.baseLayer.color.l}%`);
    s.setProperty('--surface-base-opacity', String(theme.surfaces.baseLayer.opacity));

    s.setProperty('--surface-elevated-h', String(theme.surfaces.elevatedPanel.color.h));
    s.setProperty('--surface-elevated-s', `${theme.surfaces.elevatedPanel.color.s}%`);
    s.setProperty('--surface-elevated-l', `${theme.surfaces.elevatedPanel.color.l}%`);
    s.setProperty('--surface-elevated-opacity', String(theme.surfaces.elevatedPanel.opacity));
    s.setProperty('--surface-elevated-blur', `${theme.surfaces.elevatedPanel.blur}px`);

    s.setProperty('--surface-glass-h', String(theme.surfaces.glassmorphism.color.h));
    s.setProperty('--surface-glass-s', `${theme.surfaces.glassmorphism.color.s}%`);
    s.setProperty('--surface-glass-l', `${theme.surfaces.glassmorphism.color.l}%`);
    s.setProperty('--surface-glass-opacity', String(theme.surfaces.glassmorphism.opacity));
    s.setProperty('--surface-glass-blur', `${theme.surfaces.glassmorphism.blur}px`);
    s.setProperty(
        '--surface-glass-border-opacity',
        String(theme.surfaces.glassmorphism.borderOpacity)
    );
    s.setProperty('--surface-glass-saturation', String(theme.surfaces.glassmorphism.saturation));

    // Component tokens — Navbar
    s.setProperty('--navbar-bg', hslToCssVar(theme.components.navbar.background));
    s.setProperty('--navbar-bg-opacity', String(theme.components.navbar.backgroundOpacity));
    s.setProperty('--navbar-blur', `${theme.components.navbar.blur}px`);
    s.setProperty('--navbar-text', hslToCssVar(theme.components.navbar.text));
    s.setProperty('--navbar-border', hslToCssVar(theme.components.navbar.borderColor));
    s.setProperty('--navbar-border-glow', theme.components.navbar.borderGlow ? '1' : '0');
    s.setProperty(
        '--navbar-border-glow-color',
        hslToCssVar(theme.components.navbar.borderGlowColor)
    );

    // Component tokens — Footer
    s.setProperty('--footer-bg', hslToCssVar(theme.components.footer.background));
    s.setProperty('--footer-bg-opacity', String(theme.components.footer.backgroundOpacity));
    s.setProperty('--footer-text', hslToCssVar(theme.components.footer.text));
    s.setProperty('--footer-border', hslToCssVar(theme.components.footer.borderColor));

    // Component tokens — Sidebar
    s.setProperty('--sidebar-bg', hslToCssVar(theme.components.sidebar.background));
    s.setProperty('--sidebar-bg-opacity', String(theme.components.sidebar.backgroundOpacity));
    s.setProperty('--sidebar-text', hslToCssVar(theme.components.sidebar.text));
    s.setProperty('--sidebar-active', hslToCssVar(theme.components.sidebar.activeItem));

    // Component tokens — Cards
    s.setProperty('--card-bg', hslToCssVar(theme.components.cards.background));
    s.setProperty('--card-bg-opacity', String(theme.components.cards.backgroundOpacity));
    s.setProperty('--card-text', hslToCssVar(theme.components.cards.text));
    s.setProperty('--card-border', hslToCssVar(theme.components.cards.borderColor));
    s.setProperty('--card-border-glow', theme.components.cards.borderGlow ? '1' : '0');
    s.setProperty('--card-border-glow-color', hslToCssVar(theme.components.cards.borderGlowColor));
    s.setProperty(
        '--card-barrier-shadow',
        theme.components.cards.barrierShadow.enabled ? '1' : '0'
    );
    s.setProperty(
        '--card-barrier-shadow-color',
        hslToCssVar(theme.components.cards.barrierShadow.color)
    );
    s.setProperty(
        '--card-barrier-shadow-spread',
        `${theme.components.cards.barrierShadow.spread}px`
    );
    s.setProperty('--card-barrier-shadow-blur', `${theme.components.cards.barrierShadow.blur}px`);

    // Stateful tokens
    s.setProperty('--hover-brightness', String(theme.stateful.hover.brightness));
    s.setProperty('--hover-scale', String(theme.stateful.hover.scale));
    s.setProperty('--active-brightness', String(theme.stateful.active.brightness));
    s.setProperty('--active-scale', String(theme.stateful.active.scale));
    s.setProperty('--focus-ring-color', hslToCssVar(theme.stateful.focus.ringColor));
    s.setProperty('--focus-ring-width', `${theme.stateful.focus.ringWidth}px`);
    s.setProperty('--focus-ring-offset', `${theme.stateful.focus.ringOffset}px`);

    // 3D Premium Background tokens
    if (theme.premiumBackground) {
        const pb = theme.premiumBackground;
        s.setProperty('--premium-bg-light', hslToHex(pb.colorLight));
        s.setProperty('--premium-bg-mid', hslToHex(pb.colorMid));
        s.setProperty('--premium-bg-dark', hslToHex(pb.colorDark));
        s.setProperty('--premium-bg-warm', hslToHex(pb.colorWarm));
        s.setProperty('--premium-bg-opacity', String(pb.opacity));
        s.setProperty('--premium-bg-fallback-from', hslToHex(pb.fallbackGradient.from));
        s.setProperty('--premium-bg-fallback-via', hslToHex(pb.fallbackGradient.via));
        s.setProperty('--premium-bg-fallback-to', hslToHex(pb.fallbackGradient.to));
    }

    // RGB values for rgba() usage — needed by Tailwind opacity modifiers & Safari fallbacks
    const rgbStr = (c: { h: number; s: number; l: number; a?: number }) => {
        const rgb = hslToRgb(c);
        return `${rgb.r}, ${rgb.g}, ${rgb.b}`;
    };
    s.setProperty('--primary-rgb', rgbStr(theme.colors.primary));
    s.setProperty('--primary-foreground-rgb', rgbStr(theme.colors.primaryForeground));
    s.setProperty('--primary-shadow', `rgba(${rgbStr(theme.colors.primary)}, 0.5)`);
    s.setProperty('--secondary-rgb', rgbStr(theme.colors.secondary));
    s.setProperty('--secondary-foreground-rgb', rgbStr(theme.colors.secondaryForeground));
    s.setProperty('--accent-rgb', rgbStr(theme.colors.accent));
    s.setProperty('--accent-foreground-rgb', rgbStr(theme.colors.accentForeground));
    s.setProperty('--warm-rgb', rgbStr(theme.colors.warm));
    s.setProperty('--warm-foreground-rgb', rgbStr(theme.colors.warmForeground));
    s.setProperty('--muted-rgb', rgbStr(theme.colors.muted));
    s.setProperty('--muted-foreground-rgb', rgbStr(theme.colors.mutedForeground));
    s.setProperty('--background-rgb', rgbStr(theme.colors.background));
    s.setProperty('--foreground-rgb', rgbStr(theme.colors.foreground));
    s.setProperty('--border-rgb', rgbStr(theme.colors.border));
    s.setProperty('--card-rgb', rgbStr(theme.colors.card));
    s.setProperty('--card-foreground-rgb', rgbStr(theme.colors.cardForeground));
    // Hex values for use in gradients and inline styles
    s.setProperty('--primary-hex', hslToHex(theme.colors.primary));
    s.setProperty('--accent-hex', hslToHex(theme.colors.accent));
    s.setProperty('--warm-hex', hslToHex(theme.colors.warm));
    s.setProperty('--border-hex', hslToHex(theme.colors.border));
    s.setProperty('--muted-foreground-hex', hslToHex(theme.colors.mutedForeground));
    s.setProperty('--secondary-hex', hslToHex(theme.colors.secondary));

    // Extended Palette — Comprehensive Beige Scale (Purple-White-Beige System)
    // Always inject beige hex fallbacks so CSS variables are never missing
    const BEIGE_DEFAULTS = {
        beigeRichest: { h: 30, s: 47, l: 64 },
        beigeRich: { h: 30, s: 42, l: 70 },
        beigeMedium: { h: 30, s: 35, l: 78 },
        beigeLight: { h: 30, s: 28, l: 86 },
        beigeLightest: { h: 30, s: 22, l: 93 },
        beigePearl: { h: 30, s: 15, l: 97 },
        beigeIris: { h: 285, s: 18, l: 91 },
        beigeCashmere: { h: 315, s: 12, l: 88 },
        beigePlum: { h: 310, s: 25, l: 75 },
        beigeOrchid: { h: 300, s: 20, l: 82 },
        beigeDeep: { h: 30, s: 38, l: 48 },
        beigeDark: { h: 28, s: 35, l: 35 },
        beigeEbony: { h: 25, s: 32, l: 22 },
    };
    if (theme.extendedPalette) {
        const ep = theme.extendedPalette;
        const safeHsl = (c: typeof ep.beigeRichest | undefined) =>
            c ? hslToCssVar(c) : '0 0% 90%';
        const safeRgb = (c: typeof ep.beigeRichest | undefined) => (c ? rgbStr(c) : '229,229,229');
        const safeHex = (c: typeof ep.beigeRichest | undefined) => (c ? hslToHex(c) : '#e5e5e5');

        // HSL format for direct CSS usage
        s.setProperty('--beige-richest', safeHsl(ep.beigeRichest));
        s.setProperty('--beige-rich', safeHsl(ep.beigeRich));
        s.setProperty('--beige-medium', safeHsl(ep.beigeMedium));
        s.setProperty('--beige-light', safeHsl(ep.beigeLight));
        s.setProperty('--beige-lightest', safeHsl(ep.beigeLightest));
        s.setProperty('--beige-pearl', safeHsl(ep.beigePearl));
        s.setProperty('--beige-iris', safeHsl(ep.beigeIris));
        s.setProperty('--beige-cashmere', safeHsl(ep.beigeCashmere));
        s.setProperty('--beige-plum', safeHsl(ep.beigePlum));
        s.setProperty('--beige-orchid', safeHsl(ep.beigeOrchid));
        s.setProperty('--beige-deep', safeHsl(ep.beigeDeep));
        s.setProperty('--beige-dark', safeHsl(ep.beigeDark));
        s.setProperty('--beige-ebony', safeHsl(ep.beigeEbony));

        // RGB format for Safari-compatible opacity modifiers
        s.setProperty('--beige-richest-rgb', safeRgb(ep.beigeRichest));
        s.setProperty('--beige-rich-rgb', safeRgb(ep.beigeRich));
        s.setProperty('--beige-medium-rgb', safeRgb(ep.beigeMedium));
        s.setProperty('--beige-light-rgb', safeRgb(ep.beigeLight));
        s.setProperty('--beige-lightest-rgb', safeRgb(ep.beigeLightest));
        s.setProperty('--beige-pearl-rgb', safeRgb(ep.beigePearl));
        s.setProperty('--beige-iris-rgb', safeRgb(ep.beigeIris));
        s.setProperty('--beige-cashmere-rgb', safeRgb(ep.beigeCashmere));
        s.setProperty('--beige-plum-rgb', safeRgb(ep.beigePlum));
        s.setProperty('--beige-orchid-rgb', safeRgb(ep.beigeOrchid));
        s.setProperty('--beige-deep-rgb', safeRgb(ep.beigeDeep));
        s.setProperty('--beige-dark-rgb', safeRgb(ep.beigeDark));
        s.setProperty('--beige-ebony-rgb', safeRgb(ep.beigeEbony));

        // Hex format for gradients and inline styles
        s.setProperty('--beige-richest-hex', safeHex(ep.beigeRichest));
        s.setProperty('--beige-rich-hex', safeHex(ep.beigeRich));
        s.setProperty('--beige-medium-hex', safeHex(ep.beigeMedium));
        s.setProperty('--beige-light-hex', safeHex(ep.beigeLight));
        s.setProperty('--beige-lightest-hex', safeHex(ep.beigeLightest));
        s.setProperty('--beige-pearl-hex', safeHex(ep.beigePearl));
        s.setProperty('--beige-iris-hex', safeHex(ep.beigeIris));
        s.setProperty('--beige-cashmere-hex', safeHex(ep.beigeCashmere));
        s.setProperty('--beige-plum-hex', safeHex(ep.beigePlum));
        s.setProperty('--beige-orchid-hex', safeHex(ep.beigeOrchid));
        s.setProperty('--beige-deep-hex', safeHex(ep.beigeDeep));
        s.setProperty('--beige-dark-hex', safeHex(ep.beigeDark));
        s.setProperty('--beige-ebony-hex', safeHex(ep.beigeEbony));
    } else {
        // Fallback: inject hardcoded beige hex values so glow CSS variables always resolve
        s.setProperty('--beige-richest-hex', hslToHex(BEIGE_DEFAULTS.beigeRichest));
        s.setProperty('--beige-rich-hex', hslToHex(BEIGE_DEFAULTS.beigeRich));
        s.setProperty('--beige-medium-hex', hslToHex(BEIGE_DEFAULTS.beigeMedium));
        s.setProperty('--beige-light-hex', hslToHex(BEIGE_DEFAULTS.beigeLight));
        s.setProperty('--beige-lightest-hex', hslToHex(BEIGE_DEFAULTS.beigeLightest));
        s.setProperty('--beige-pearl-hex', hslToHex(BEIGE_DEFAULTS.beigePearl));
        s.setProperty('--beige-iris-hex', hslToHex(BEIGE_DEFAULTS.beigeIris));
        s.setProperty('--beige-cashmere-hex', hslToHex(BEIGE_DEFAULTS.beigeCashmere));
        s.setProperty('--beige-plum-hex', hslToHex(BEIGE_DEFAULTS.beigePlum));
        s.setProperty('--beige-orchid-hex', hslToHex(BEIGE_DEFAULTS.beigeOrchid));
        s.setProperty('--beige-deep-hex', hslToHex(BEIGE_DEFAULTS.beigeDeep));
        s.setProperty('--beige-dark-hex', hslToHex(BEIGE_DEFAULTS.beigeDark));
        s.setProperty('--beige-ebony-hex', hslToHex(BEIGE_DEFAULTS.beigeEbony));
    }

    // Decorative line colors (independent from CTA / primary palette)
    const lineColor1 = theme.decorativeLines?.color1 || theme.colors.primary;
    const lineColor2 = theme.decorativeLines?.color2 || theme.colors.accent;
    s.setProperty('--line-color-1-hex', hslToHex(lineColor1));
    s.setProperty('--line-color-2-hex', hslToHex(lineColor2));

    // Gradient glow effect for home page objects
    const glowColor1 = theme.gradientGlow?.color1 || theme.colors.primary;
    const glowColor2 = theme.gradientGlow?.color2 || theme.colors.secondary;
    const glowOpacity = theme.gradientGlow?.opacity ?? 0.35;
    const glowBlur = theme.gradientGlow?.blur ?? 32;
    const glowSpread = theme.gradientGlow?.spread ?? 8;
    s.setProperty('--glow-color-1-hex', hslToHex(glowColor1));
    s.setProperty('--glow-color-2-hex', hslToHex(glowColor2));
    s.setProperty('--glow-opacity', String(glowOpacity));
    s.setProperty('--glow-blur', `${glowBlur}px`);
    s.setProperty('--glow-spread', `${glowSpread}px`);

    // Hero Glass Panel layout settings
    s.setProperty('--glass-radius', `${theme.heroGlassPanel?.radius ?? 20}px`);
    s.setProperty('--glass-panel-max-width', `${theme.heroGlassPanel?.maxWidth ?? 1600}px`);
    s.setProperty('--glass-panel-min-height', `${theme.heroGlassPanel?.minHeight ?? 0}px`);
    s.setProperty('--glass-panel-padding', `${theme.heroGlassPanel?.padding ?? 24}px`);

    // Hero Layout dimensions (carousel, LC panel, text containers)
    s.setProperty('--carousel-max-width', `${theme.heroLayout?.carouselMaxWidth ?? 1024}px`);
    s.setProperty('--carousel-aspect-ratio', theme.heroLayout?.carouselAspectRatio ?? '16/7');
    s.setProperty('--lc-panel-max-width', `${theme.heroLayout?.lcPanelMaxWidth ?? 1024}px`);
    s.setProperty('--lc-panel-min-height', `${theme.heroLayout?.lcPanelMinHeight ?? 0}px`);
    s.setProperty('--hero-headline-max-width', `${theme.heroLayout?.headlineMaxWidth ?? 900}px`);
    s.setProperty(
        '--hero-description-max-width',
        `${theme.heroLayout?.descriptionMaxWidth ?? 800}px`
    );

    // Hero Layout absolute positioning (Free-Move mode)
    if (theme.heroLayout?.glassPanelPosition) {
        s.setProperty('--glass-panel-position-x', `${theme.heroLayout.glassPanelPosition.x}px`);
        s.setProperty('--glass-panel-position-y', `${theme.heroLayout.glassPanelPosition.y}px`);
        s.setProperty(
            '--glass-panel-position-width',
            `${theme.heroLayout.glassPanelPosition.width}px`
        );
        s.setProperty(
            '--glass-panel-position-height',
            `${theme.heroLayout.glassPanelPosition.height}px`
        );
    }
    if (theme.heroLayout?.carouselPosition) {
        s.setProperty('--carousel-position-x', `${theme.heroLayout.carouselPosition.x}px`);
        s.setProperty('--carousel-position-y', `${theme.heroLayout.carouselPosition.y}px`);
        s.setProperty('--carousel-position-width', `${theme.heroLayout.carouselPosition.width}px`);
        s.setProperty(
            '--carousel-position-height',
            `${theme.heroLayout.carouselPosition.height}px`
        );
    }
    if (theme.heroLayout?.lcPanelPosition) {
        s.setProperty('--lc-panel-position-x', `${theme.heroLayout.lcPanelPosition.x}px`);
        s.setProperty('--lc-panel-position-y', `${theme.heroLayout.lcPanelPosition.y}px`);
        s.setProperty('--lc-panel-position-width', `${theme.heroLayout.lcPanelPosition.width}px`);
        s.setProperty('--lc-panel-position-height', `${theme.heroLayout.lcPanelPosition.height}px`);
    }

    // Surface elevation
    s.setProperty('--surface-elevated-elevation', String(theme.surfaces.elevatedPanel.elevation));

    // Typography tokens
    s.setProperty('--heading-color', hslToCssVar(theme.typography.headingColor));
    s.setProperty('--body-color', hslToCssVar(theme.typography.bodyColor));
    s.setProperty('--link-color', hslToCssVar(theme.typography.linkColor));
    s.setProperty('--link-hover-color', hslToCssVar(theme.typography.linkHoverColor));

    if (theme.typography.textShadow.enabled) {
        const ts = theme.typography.textShadow;
        const tsHex = hslToHex(ts.color);
        s.setProperty('--text-shadow', `${ts.x}px ${ts.y}px ${ts.blur}px ${tsHex}`);
    } else {
        s.setProperty('--text-shadow', 'none');
    }

    // Typography barrier effect
    if (theme.typography.barrierEffect.enabled) {
        const b = theme.typography.barrierEffect;
        const bHex = hslToHex(b.color);
        const i = b.intensity;
        switch (b.type) {
            case 'shadow':
                s.setProperty('--barrier-effect', `0 2px ${4 * i}px ${bHex}`);
                break;
            case 'outline':
                s.setProperty(
                    '--barrier-effect',
                    `1px 1px 0 ${bHex}, -1px -1px 0 ${bHex}, 1px -1px 0 ${bHex}, -1px 1px 0 ${bHex}`
                );
                break;
            case 'glow': {
                const glowAlpha = `hsla(${b.color.h}, ${b.color.s}%, ${b.color.l}%, ${i * 0.5})`;
                s.setProperty(
                    '--barrier-effect',
                    `0 0 ${12 * i}px ${bHex}, 0 0 ${24 * i}px ${glowAlpha}`
                );
                break;
            }
        }
    } else {
        s.setProperty('--barrier-effect', 'none');
    }

    // Background effects
    const fx = theme.backgroundEffects;
    s.setProperty('--bg-effect-type', fx.type);
    if (fx.type === 'solid' && fx.solidColor) {
        s.setProperty('--bg-effect', hslToCssVar(fx.solidColor));
    } else if (fx.type === 'linear-gradient' && fx.linearGradient) {
        const stops = fx.linearGradient.stops
            .map((st) => `hsl(${st.color.h}, ${st.color.s}%, ${st.color.l}%) ${st.position}%`)
            .join(', ');
        s.setProperty('--bg-effect', `linear-gradient(${fx.linearGradient.angle}deg, ${stops})`);
    } else if (fx.type === 'radial-gradient' && fx.radialGradient) {
        const stops = fx.radialGradient.stops
            .map((st) => `hsl(${st.color.h}, ${st.color.s}%, ${st.color.l}%) ${st.position}%`)
            .join(', ');
        s.setProperty(
            '--bg-effect',
            `radial-gradient(${fx.radialGradient.shape} at ${fx.radialGradient.position.x}% ${fx.radialGradient.position.y}%, ${stops})`
        );
    } else if (fx.type === 'mesh-gradient' && fx.meshGradient) {
        const gradients = fx.meshGradient.stops
            .map(
                (st) =>
                    `radial-gradient(circle at ${st.position.x}% ${st.position.y}%, hsla(${st.color.h}, ${st.color.s}%, ${st.color.l}%, 0.8) 0%, transparent 50%)`
            )
            .join(', ');
        s.setProperty('--bg-effect', gradients);
    } else if (fx.type === 'noise' && fx.noise) {
        s.setProperty('--bg-effect', 'none');
        s.setProperty('--bg-noise-opacity', String(fx.noise.opacity));
        s.setProperty('--bg-noise-scale', String(fx.noise.scale));
        s.setProperty('--bg-noise-animated', fx.noise.animated ? '1' : '0');
    } else if (fx.type === 'svg-pattern' && fx.svgPattern) {
        s.setProperty('--bg-effect', 'none');
        s.setProperty('--bg-pattern-type', fx.svgPattern.pattern);
        s.setProperty(
            '--bg-pattern-color',
            `hsl(${fx.svgPattern.color.h}, ${fx.svgPattern.color.s}%, ${fx.svgPattern.color.l}%)`
        );
        s.setProperty('--bg-pattern-opacity', String(fx.svgPattern.opacity));
        s.setProperty('--bg-pattern-scale', String(fx.svgPattern.scale));
    }

    // Auto-adjusting font-weight: toggle class based on background lightness
    // Dark backgrounds (l < 40) get bolder weights for WCAG readability
    // Light backgrounds get thinner, more elegant weights
    const bgLightness = theme.colors.background.l;
    if (bgLightness < 40) {
        root.classList.add('theme-dark-bg');
        root.classList.remove('theme-light-bg');
    } else {
        root.classList.add('theme-light-bg');
        root.classList.remove('theme-dark-bg');
    }
}

export function ThemeConfigProvider({ children }: { children: React.ReactNode }) {
    const [initialData] = useState(() => loadThemeFromStorage());
    const [theme] = useState<ThemeConfig>(() => initialData.theme);
    const [activePresetId] = useState<string>(() => initialData.presetId);

    // Inject CSS variables before paint so production matches dev (no theme flash)
    useLayoutEffect(() => {
        injectCSSVariables(theme);
    }, [theme]);

    // Persist to localStorage (runs once on mount with current values)
    useState(() => {
        saveThemeToStorage(theme, activePresetId);
    });

    const value: ThemeConfigContextValue = {
        theme,
        activePresetId,
    };

    return <ThemeConfigContext.Provider value={value}>{children}</ThemeConfigContext.Provider>;
}

export function useThemeConfig(): ThemeConfigContextValue {
    const ctx = useContext(ThemeConfigContext);
    if (!ctx) {
        throw new Error('useThemeConfig must be used within a ThemeConfigProvider');
    }
    return ctx;
}
