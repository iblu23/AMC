import {
    createContext,
    useContext,
    useCallback,
    useEffect,
    useLayoutEffect,
    useState,
    useMemo,
    useRef,
} from 'react';
import type { ThemeConfig, ExportFormat } from '@/types/theme';
import {
    themePresets,
    getDefaultTheme,
    presetList as hardcodedPresetList,
} from '@/data/themePresets';
import { hslToCssVar, hslToHex, hslToRgb } from '@/utils/themeContrast';
import type { ThemeBridgeMessage } from '@/hooks/useThemeBridge';
import { fetchWithRetry } from '@/utils/fetchWithRetry';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
const STORAGE_KEY = 'amc-theme-config';
const ACTIVE_PRESET_KEY = 'amc-active-preset';
const BROADCAST_CHANNEL_NAME = 'amc-theme-bridge';

// Allowed origins for postMessage security
const ALLOWED_ORIGINS = [
    typeof window !== 'undefined' ? window.location.origin : '',
    'http://localhost:3000',
    'http://localhost:5173',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:5173',
];

export interface PresetListItem {
    id: string;
    name: string;
    description: string;
    isBuiltin: boolean;
}

interface ThemeConfigContextValue {
    theme: ThemeConfig;
    draftTheme: ThemeConfig;
    isDraftDirty: boolean;
    isEditMode: boolean;
    activePresetId: string;
    presets: PresetListItem[];
    presetsLoading: boolean;
    setTheme: (theme: ThemeConfig) => void;
    updateTheme: (updater: (prev: ThemeConfig) => ThemeConfig) => void;
    applyPreset: (presetId: string) => void;
    resetToDefault: () => void;
    exportTheme: (format: ExportFormat) => string;
    importTheme: (json: string) => boolean;
    saveCurrentAsPreset: (presetId: string, name: string, description?: string) => Promise<boolean>;
    updatePresetOnBackend: (presetId: string) => Promise<boolean>;
    deletePreset: (presetId: string) => Promise<boolean>;
    refreshPresets: () => Promise<void>;
    randomizeTheme: () => void;
    enterEditMode: () => void;
    exitEditMode: (discard?: boolean) => void;
    commitDraftToSite: () => Promise<boolean>;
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

function generateCSSExport(theme: ThemeConfig): string {
    const lines: string[] = [
        `/* Theme: ${theme.name} */`,
        '/* Generated by AMC Theme Configuration Engine */',
        `/* Version: ${theme.version} */`,
        '',
        ':root {',
    ];

    const addVar = (name: string, value: string) => lines.push(`  ${name}: ${value};`);

    addVar('--background', hslToCssVar(theme.colors.background));
    addVar('--foreground', hslToCssVar(theme.colors.foreground));
    addVar('--primary', hslToCssVar(theme.colors.primary));
    addVar('--primary-foreground', hslToCssVar(theme.colors.primaryForeground));
    addVar('--secondary', hslToCssVar(theme.colors.secondary));
    addVar('--secondary-foreground', hslToCssVar(theme.colors.secondaryForeground));
    addVar('--accent', hslToCssVar(theme.colors.accent));
    addVar('--accent-foreground', hslToCssVar(theme.colors.accentForeground));
    addVar('--warm', hslToCssVar(theme.colors.warm));
    addVar('--warm-foreground', hslToCssVar(theme.colors.warmForeground));
    addVar('--muted', hslToCssVar(theme.colors.muted));
    addVar('--muted-foreground', hslToCssVar(theme.colors.mutedForeground));
    addVar('--border', hslToCssVar(theme.colors.border));
    addVar('--card', hslToCssVar(theme.colors.card));
    addVar('--card-foreground', hslToCssVar(theme.colors.cardForeground));
    lines.push('');
    addVar('--success', hslToCssVar(theme.semantic.success));
    addVar('--success-foreground', hslToCssVar(theme.semantic.successForeground));
    addVar('--warning', hslToCssVar(theme.semantic.warning));
    addVar('--warning-foreground', hslToCssVar(theme.semantic.warningForeground));
    addVar('--error', hslToCssVar(theme.semantic.error));
    addVar('--error-foreground', hslToCssVar(theme.semantic.errorForeground));
    addVar('--info', hslToCssVar(theme.semantic.info));
    addVar('--info-foreground', hslToCssVar(theme.semantic.infoForeground));
    lines.push('');
    const pRgb = hslToRgb(theme.colors.primary);
    addVar('--primary-rgb', `${pRgb.r}, ${pRgb.g}, ${pRgb.b}`);
    addVar('--primary-shadow', `rgba(${pRgb.r}, ${pRgb.g}, ${pRgb.b}, 0.5)`);
    const wRgb = hslToRgb(theme.colors.warm);
    addVar('--warm-rgb', `${wRgb.r}, ${wRgb.g}, ${wRgb.b}`);

    lines.push('');
    lines.push('  /* Surface tokens */');
    addVar('--surface-base-h', String(theme.surfaces.baseLayer.color.h));
    addVar('--surface-base-s', `${theme.surfaces.baseLayer.color.s}%`);
    addVar('--surface-base-l', `${theme.surfaces.baseLayer.color.l}%`);
    addVar('--surface-base-opacity', String(theme.surfaces.baseLayer.opacity));
    addVar('--surface-elevated-h', String(theme.surfaces.elevatedPanel.color.h));
    addVar('--surface-elevated-s', `${theme.surfaces.elevatedPanel.color.s}%`);
    addVar('--surface-elevated-l', `${theme.surfaces.elevatedPanel.color.l}%`);
    addVar('--surface-elevated-opacity', String(theme.surfaces.elevatedPanel.opacity));
    addVar('--surface-elevated-blur', `${theme.surfaces.elevatedPanel.blur}px`);
    addVar('--surface-elevated-elevation', String(theme.surfaces.elevatedPanel.elevation));
    addVar('--surface-glass-h', String(theme.surfaces.glassmorphism.color.h));
    addVar('--surface-glass-s', `${theme.surfaces.glassmorphism.color.s}%`);
    addVar('--surface-glass-l', `${theme.surfaces.glassmorphism.color.l}%`);
    addVar('--surface-glass-opacity', String(theme.surfaces.glassmorphism.opacity));
    addVar('--surface-glass-blur', `${theme.surfaces.glassmorphism.blur}px`);
    addVar('--surface-glass-border-opacity', String(theme.surfaces.glassmorphism.borderOpacity));
    addVar('--surface-glass-saturation', String(theme.surfaces.glassmorphism.saturation));

    lines.push('');
    lines.push('  /* Component tokens */');
    addVar('--navbar-bg', hslToCssVar(theme.components.navbar.background));
    addVar('--navbar-bg-opacity', String(theme.components.navbar.backgroundOpacity));
    addVar('--navbar-blur', `${theme.components.navbar.blur}px`);
    addVar('--navbar-text', hslToCssVar(theme.components.navbar.text));
    addVar('--navbar-border', hslToCssVar(theme.components.navbar.borderColor));
    addVar('--footer-bg', hslToCssVar(theme.components.footer.background));
    addVar('--footer-bg-opacity', String(theme.components.footer.backgroundOpacity));
    addVar('--footer-text', hslToCssVar(theme.components.footer.text));
    addVar('--footer-border', hslToCssVar(theme.components.footer.borderColor));
    addVar('--sidebar-bg', hslToCssVar(theme.components.sidebar.background));
    addVar('--sidebar-bg-opacity', String(theme.components.sidebar.backgroundOpacity));
    addVar('--sidebar-text', hslToCssVar(theme.components.sidebar.text));
    addVar('--sidebar-active', hslToCssVar(theme.components.sidebar.activeItem));
    addVar('--card-bg', hslToCssVar(theme.components.cards.background));
    addVar('--card-bg-opacity', String(theme.components.cards.backgroundOpacity));
    addVar('--card-text', hslToCssVar(theme.components.cards.text));
    addVar('--card-border', hslToCssVar(theme.components.cards.borderColor));
    addVar('--navbar-border-glow', theme.components.navbar.borderGlow ? '1' : '0');
    addVar('--navbar-border-glow-color', hslToCssVar(theme.components.navbar.borderGlowColor));
    addVar('--card-border-glow', theme.components.cards.borderGlow ? '1' : '0');
    addVar('--card-border-glow-color', hslToCssVar(theme.components.cards.borderGlowColor));
    addVar('--card-barrier-shadow', theme.components.cards.barrierShadow.enabled ? '1' : '0');
    addVar('--card-barrier-shadow-color', hslToCssVar(theme.components.cards.barrierShadow.color));
    addVar('--card-barrier-shadow-spread', `${theme.components.cards.barrierShadow.spread}px`);
    addVar('--card-barrier-shadow-blur', `${theme.components.cards.barrierShadow.blur}px`);

    lines.push('');
    lines.push('  /* Background effects */');
    addVar('--bg-effect-type', theme.backgroundEffects.type);
    if (theme.backgroundEffects.noise) {
        addVar('--bg-noise-opacity', String(theme.backgroundEffects.noise.opacity));
        addVar('--bg-noise-scale', String(theme.backgroundEffects.noise.scale));
        addVar('--bg-noise-animated', theme.backgroundEffects.noise.animated ? '1' : '0');
    }
    if (theme.backgroundEffects.svgPattern) {
        const sp = theme.backgroundEffects.svgPattern;
        addVar('--bg-pattern-type', sp.pattern);
        addVar('--bg-pattern-color', `hsl(${sp.color.h}, ${sp.color.s}%, ${sp.color.l}%)`);
        addVar('--bg-pattern-opacity', String(sp.opacity));
        addVar('--bg-pattern-scale', String(sp.scale));
    }

    lines.push('');
    lines.push('  /* Typography tokens */');
    addVar('--heading-color', hslToCssVar(theme.typography.headingColor));
    addVar('--body-color', hslToCssVar(theme.typography.bodyColor));
    addVar('--link-color', hslToCssVar(theme.typography.linkColor));
    addVar('--link-hover-color', hslToCssVar(theme.typography.linkHoverColor));

    lines.push('');
    lines.push('  /* Stateful tokens */');
    addVar('--hover-brightness', String(theme.stateful.hover.brightness));
    addVar('--hover-scale', String(theme.stateful.hover.scale));
    addVar('--active-brightness', String(theme.stateful.active.brightness));
    addVar('--active-scale', String(theme.stateful.active.scale));
    addVar('--focus-ring-color', hslToCssVar(theme.stateful.focus.ringColor));
    addVar('--focus-ring-width', `${theme.stateful.focus.ringWidth}px`);
    addVar('--focus-ring-offset', `${theme.stateful.focus.ringOffset}px`);

    lines.push('');
    lines.push('  /* Text shadow & barrier */');
    if (theme.typography.textShadow.enabled) {
        const ts = theme.typography.textShadow;
        const tsHex = hslToHex(ts.color);
        addVar('--text-shadow', `${ts.x}px ${ts.y}px ${ts.blur}px ${tsHex}`);
    } else {
        addVar('--text-shadow', 'none');
    }
    addVar('--barrier-effect', theme.typography.barrierEffect.enabled ? '1' : '0');

    if (theme.premiumBackground) {
        lines.push('');
        lines.push('  /* Premium background tokens */');
        addVar('--premium-bg-light', hslToHex(theme.premiumBackground.colorLight));
        addVar('--premium-bg-mid', hslToHex(theme.premiumBackground.colorMid));
        addVar('--premium-bg-dark', hslToHex(theme.premiumBackground.colorDark));
        addVar('--premium-bg-warm', hslToHex(theme.premiumBackground.colorWarm));
        addVar('--premium-bg-opacity', String(theme.premiumBackground.opacity));
        addVar(
            '--premium-bg-fallback-from',
            hslToHex(theme.premiumBackground.fallbackGradient.from)
        );
        addVar('--premium-bg-fallback-via', hslToHex(theme.premiumBackground.fallbackGradient.via));
        addVar('--premium-bg-fallback-to', hslToHex(theme.premiumBackground.fallbackGradient.to));
    }

    lines.push('}');
    return lines.join('\n');
}

// Backend preset cache: presetId -> ThemeConfig
const backendPresetsCache = new Map<string, ThemeConfig>();

function getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const token = localStorage.getItem('admin_token');
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
}

export function ThemeConfigProvider({ children }: { children: React.ReactNode }) {
    const [initialData] = useState(() => loadThemeFromStorage());
    const [theme, setThemeState] = useState<ThemeConfig>(() => initialData.theme);
    const [activePresetId, setActivePresetId] = useState<string>(() => initialData.presetId);
    const [presets, setPresets] = useState<PresetListItem[]>(() =>
        hardcodedPresetList.map((p) => ({
            id: p.id,
            name: p.name,
            description: p.description,
            isBuiltin: true,
        }))
    );
    const [presetsLoading, setPresetsLoading] = useState(true);
    const didFetch = useRef(false);

    // Draft/Edit mode: editor works on draftTheme, committed theme stays on site
    const [isEditMode, setIsEditMode] = useState(false);
    const [draftTheme, setDraftTheme] = useState<ThemeConfig>(() => initialData.theme);
    const committedThemeRef = useRef<ThemeConfig>(initialData.theme);
    const committedPresetRef = useRef<string>(initialData.presetId);

    // Load presets from backend on mount
    useEffect(() => {
        if (didFetch.current) return;
        didFetch.current = true;

        const loadPresets = async () => {
            try {
                const json = await fetchWithRetry(async () => {
                    const res = await fetch(`${API_BASE_URL}/settings/theme-presets`);
                    if (!res.ok) throw new Error(`Theme presets: HTTP ${res.status}`);
                    return res.json();
                });
                if (json.success && Array.isArray(json.data) && json.data.length > 0) {
                    const items: PresetListItem[] = json.data.map(
                        (p: {
                            presetId: string;
                            name: string;
                            description: string;
                            isBuiltin: boolean;
                            config: ThemeConfig;
                        }) => ({
                            id: p.presetId,
                            name: p.name,
                            description: p.description,
                            isBuiltin: p.isBuiltin,
                        })
                    );
                    setPresets(items);

                    // Cache all preset configs
                    backendPresetsCache.clear();
                    for (const p of json.data) {
                        backendPresetsCache.set(p.presetId, p.config as ThemeConfig);
                    }

                    // Reconcile backend active preset with local storage.
                    // If local theme is missing or points to a different preset, backend wins.
                    const hasStoredTheme =
                        typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY);
                    const storedPresetId =
                        typeof localStorage !== 'undefined'
                            ? localStorage.getItem(ACTIVE_PRESET_KEY)
                            : null;
                    try {
                        const activeRes = await fetchWithRetry(async () => {
                            const res = await fetch(
                                `${API_BASE_URL}/settings/theme-presets/active`
                            );
                            if (!res.ok) throw new Error(`Active preset: HTTP ${res.status}`);
                            return res.json();
                        });
                        const id = activeRes?.data?.activePresetId;
                        const config =
                            id &&
                            (backendPresetsCache.get(id) ||
                                themePresets[id as keyof typeof themePresets]);

                        const shouldApplyBackendTheme =
                            !!id && !!config && (!hasStoredTheme || storedPresetId !== id);

                        if (shouldApplyBackendTheme && config) {
                            setThemeState(structuredClone(config));
                            setActivePresetId(id);
                        }
                    } catch {
                        // Keep current locally loaded preset as fallback
                    }
                }
            } catch (err) {
                console.error('Failed to load theme presets:', err);
                // Fall back to hardcoded presets (already set as default)
            } finally {
                setPresetsLoading(false);
            }
        };

        loadPresets();
    }, []);

    // Inject CSS variables before paint so production matches dev (no theme flash)
    useLayoutEffect(() => {
        injectCSSVariables(theme);
    }, [theme]);

    // Persist to localStorage
    useEffect(() => {
        saveThemeToStorage(theme, activePresetId);
    }, [theme, activePresetId]);

    // Theme Bridge: Broadcast theme updates via postMessage and BroadcastChannel
    const broadcastChannelRef = useRef<BroadcastChannel | null>(null);
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Initialize BroadcastChannel
    useEffect(() => {
        try {
            broadcastChannelRef.current = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        } catch {
            // BroadcastChannel not available
        }
        return () => {
            broadcastChannelRef.current?.close();
        };
    }, []);

    // Broadcast committed theme updates (skip when in edit mode — draft broadcast handles it)
    useEffect(() => {
        if (isEditMode) return;

        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }

        debounceTimerRef.current = setTimeout(() => {
            const message: ThemeBridgeMessage = {
                type: 'THEME_UPDATE',
                payload: theme,
                timestamp: Date.now(),
                source: 'theme-editor',
            };

            // Broadcast via BroadcastChannel (same-origin)
            broadcastChannelRef.current?.postMessage(message);

            // Broadcast to child iframes via postMessage
            const iframes = document.querySelectorAll('iframe');
            iframes.forEach((iframe) => {
                try {
                    iframe.contentWindow?.postMessage(message, window.location.origin);
                } catch {
                    // Cross-origin iframe, skip
                }
            });
        }, 16); // ~60fps debounce

        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
        };
    }, [theme, isEditMode]);

    // Listen for theme updates from parent window (when in iframe/preview mode)
    useEffect(() => {
        const isInIframe = window.self !== window.top;

        const handleMessage = (event: MessageEvent) => {
            // Validate origin
            if (!ALLOWED_ORIGINS.includes(event.origin)) {
                return;
            }

            const message = event.data as ThemeBridgeMessage;
            if (!message?.type || message.source !== 'theme-editor') {
                return;
            }

            if (message.type === 'THEME_UPDATE' && message.payload) {
                console.log('[ThemeBridge:preview] Received THEME_UPDATE', {
                    timestamp: message.timestamp,
                });
                setThemeState(message.payload as ThemeConfig);
                setActivePresetId('custom');

                // Send acknowledgment
                const ack: ThemeBridgeMessage = {
                    type: 'UPDATE_ACKNOWLEDGED',
                    payload: { timestamp: message.timestamp },
                    timestamp: Date.now(),
                    source: 'theme-preview',
                };
                event.source?.postMessage(ack, { targetOrigin: event.origin });
            }

            if (message.type === 'REQUEST_CURRENT_STATE') {
                const response: ThemeBridgeMessage = {
                    type: 'CURRENT_STATE_RESPONSE',
                    payload: theme,
                    timestamp: Date.now(),
                    source: 'theme-preview',
                };
                event.source?.postMessage(response, { targetOrigin: event.origin });
            }
        };

        // Only listen if we're in an iframe or BroadcastChannel is active
        window.addEventListener('message', handleMessage);

        // Also listen on BroadcastChannel
        const bcHandler = (event: MessageEvent) => {
            handleMessage({
                ...event,
                origin: window.location.origin,
                source: window,
            } as MessageEvent);
        };
        broadcastChannelRef.current?.addEventListener('message', bcHandler);

        // Send APP_READY if in iframe
        if (isInIframe) {
            const readyMessage: ThemeBridgeMessage = {
                type: 'APP_READY',
                timestamp: Date.now(),
                source: 'theme-preview',
            };
            window.parent.postMessage(readyMessage, '*');
            console.log('[ThemeBridge:preview] Sent APP_READY');
        }

        return () => {
            window.removeEventListener('message', handleMessage);
        };
    }, [theme]);

    const setTheme = useCallback(
        (newTheme: ThemeConfig) => {
            if (isEditMode) {
                setDraftTheme(newTheme);
            } else {
                setThemeState(newTheme);
            }
            setActivePresetId('custom');
        },
        [isEditMode]
    );

    const updateTheme = useCallback(
        (updater: (prev: ThemeConfig) => ThemeConfig) => {
            if (isEditMode) {
                setDraftTheme((prev) => updater(prev));
            } else {
                setThemeState((prev) => updater(prev));
            }
            setActivePresetId('custom');
        },
        [isEditMode]
    );

    const applyPreset = useCallback(
        (presetId: string) => {
            // Try backend cache first, then hardcoded fallback
            const config =
                backendPresetsCache.get(presetId) ||
                themePresets[presetId as keyof typeof themePresets];
            if (config) {
                const cloned = structuredClone(config);
                if (isEditMode) {
                    setDraftTheme(cloned);
                } else {
                    setThemeState(cloned);
                }
                setActivePresetId(presetId);
            }
        },
        [isEditMode]
    );

    const resetToDefault = useCallback(() => {
        const def = getDefaultTheme();
        if (isEditMode) {
            setDraftTheme(def);
        } else {
            setThemeState(def);
        }
        setActivePresetId('royal-wellness');
    }, [isEditMode]);

    const exportTheme = useCallback(
        (format: ExportFormat): string => {
            const themeToExport = isEditMode ? draftTheme : theme;
            if (format === 'json') {
                return JSON.stringify(themeToExport, null, 2);
            }
            return generateCSSExport(themeToExport);
        },
        [theme, draftTheme, isEditMode]
    );

    const importTheme = useCallback(
        (json: string): boolean => {
            try {
                const parsed = JSON.parse(json) as ThemeConfig;
                if (parsed.colors && parsed.semantic && parsed.surfaces) {
                    if (isEditMode) {
                        setDraftTheme(parsed);
                    } else {
                        setThemeState(parsed);
                    }
                    setActivePresetId('custom');
                    return true;
                }
                return false;
            } catch {
                return false;
            }
        },
        [isEditMode]
    );

    const randomizeTheme = useCallback(() => {
        // "Luxury Feminine & Medical Exclusivity" curated randomizer
        const ri = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
        const rf = (min: number, max: number) =>
            Math.round((Math.random() * (max - min) + min) * 100) / 100;
        const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

        type HSL = { h: number; s: number; l: number };

        // ── Base (60%): Off-whites, Pearl, Alabaster, Medical Greige ──
        const baseLight = (): HSL => ({ h: ri(28, 55), s: ri(5, 18), l: ri(91, 97) });
        const baseDark = (): HSL => ({ h: ri(25, 50), s: ri(8, 20), l: ri(12, 25) });

        // ── Accents (30%): Muted Rose, Dusty Sage, Champagne, Deep Fig ──
        const accentFamilies = {
            rose: () => ({ h: ri(340, 358), s: ri(22, 42), l: ri(55, 72) }) as HSL,
            sage: () => ({ h: ri(130, 165), s: ri(15, 35), l: ri(48, 65) }) as HSL,
            champagne: () => ({ h: ri(35, 52), s: ri(30, 52), l: ri(72, 86) }) as HSL,
            fig: () => ({ h: ri(280, 320), s: ri(20, 45), l: ri(28, 48) }) as HSL,
        };
        const familyKeys = Object.keys(accentFamilies) as (keyof typeof accentFamilies)[];
        const primaryFamily = pick(familyKeys);
        const secondaryFamily = pick(familyKeys.filter((k) => k !== primaryFamily));
        const primaryAccent = accentFamilies[primaryFamily]();
        const secondaryAccent = accentFamilies[secondaryFamily]();

        // ── Finishes (10%): Polished Brass, Brushed Copper, Soft Chrome ──
        const finishFamilies = {
            brass: () => ({ h: ri(40, 52), s: ri(48, 68), l: ri(50, 62) }) as HSL,
            copper: () => ({ h: ri(15, 30), s: ri(40, 60), l: ri(45, 58) }) as HSL,
            chrome: () => ({ h: ri(210, 230), s: ri(3, 10), l: ri(68, 82) }) as HSL,
        };
        const finishColor =
            finishFamilies[pick(Object.keys(finishFamilies) as (keyof typeof finishFamilies)[])]();

        // Foreground for any accent (ensure readable contrast)
        const accentFg = (a: HSL): HSL =>
            a.l > 55
                ? { h: a.h, s: ri(12, 28), l: ri(10, 22) }
                : { h: a.h, s: ri(5, 14), l: ri(92, 98) };

        const bg = baseLight();
        const fg = baseDark();
        const muted = (): HSL => ({ h: ri(30, 50), s: ri(5, 12), l: ri(80, 90) });
        const mutedFg = (): HSL => ({ h: ri(30, 50), s: ri(5, 15), l: ri(35, 50) });
        const border = (): HSL => ({ h: ri(30, 50), s: ri(8, 18), l: ri(78, 88) });
        const warm = (): HSL => ({ h: ri(32, 48), s: ri(35, 55), l: ri(68, 82) });
        const warmFg = (): HSL => ({ h: ri(32, 48), s: ri(18, 32), l: ri(18, 30) });

        // Semantic: muted, professional tones
        const semSuccess = (): HSL => ({ h: ri(140, 160), s: ri(25, 40), l: ri(42, 55) });
        const semWarning = (): HSL => ({ h: ri(36, 48), s: ri(42, 60), l: ri(52, 64) });
        const semError = (): HSL => ({ h: ri(350, 360), s: ri(35, 52), l: ri(48, 60) });
        const semInfo = (): HSL => ({ h: ri(200, 220), s: ri(25, 40), l: ri(50, 62) });

        // Tinted near-white for premium BG blending
        const tintedLight = (hue: number): HSL => ({ h: hue, s: ri(10, 22), l: ri(88, 95) });

        const setter = isEditMode ? setDraftTheme : setThemeState;
        setter((prev) => {
            const randomized: ThemeConfig = {
                ...prev,
                name: 'Randomized Luxury',
                colors: {
                    primary: primaryAccent,
                    primaryForeground: accentFg(primaryAccent),
                    secondary: secondaryAccent,
                    secondaryForeground: accentFg(secondaryAccent),
                    accent: finishColor,
                    accentForeground: accentFg(finishColor),
                    warm: warm(),
                    warmForeground: warmFg(),
                    muted: muted(),
                    mutedForeground: mutedFg(),
                    background: bg,
                    foreground: fg,
                    border: border(),
                    card: baseLight(),
                    cardForeground: baseDark(),
                },
                semantic: {
                    success: semSuccess(),
                    successForeground: { h: ri(140, 160), s: ri(5, 12), l: ri(95, 98) },
                    warning: semWarning(),
                    warningForeground: { h: ri(36, 48), s: ri(15, 25), l: ri(15, 25) },
                    error: semError(),
                    errorForeground: { h: ri(350, 360), s: ri(5, 12), l: ri(95, 98) },
                    info: semInfo(),
                    infoForeground: { h: ri(200, 220), s: ri(5, 12), l: ri(95, 98) },
                },
                surfaces: {
                    baseLayer: {
                        color: { h: bg.h, s: ri(3, 10), l: ri(93, 98) },
                        opacity: rf(0.88, 0.98),
                    },
                    elevatedPanel: {
                        color: { h: ri(30, 50), s: ri(5, 12), l: ri(96, 99) },
                        opacity: rf(0.72, 0.92),
                        blur: ri(14, 32),
                        elevation: ri(1, 3),
                    },
                    glassmorphism: {
                        color: { h: ri(30, 50), s: ri(5, 15), l: ri(95, 99) },
                        opacity: rf(0.15, 0.32),
                        blur: ri(18, 42),
                        borderOpacity: rf(0.1, 0.22),
                        saturation: rf(1.0, 1.35),
                    },
                },
                backgroundEffects: {
                    ...prev.backgroundEffects,
                    type: pick(['mesh-gradient', 'radial-gradient', 'linear-gradient'] as const),
                    solidColor: bg,
                    linearGradient: {
                        angle: ri(125, 200),
                        stops: [
                            { color: baseLight(), position: 0 },
                            { color: tintedLight(primaryAccent.h), position: 50 },
                            { color: baseLight(), position: 100 },
                        ],
                    },
                    radialGradient: {
                        shape: 'ellipse',
                        position: { x: ri(30, 70), y: ri(20, 60) },
                        stops: [
                            { color: tintedLight(primaryAccent.h), position: 0 },
                            { color: baseLight(), position: ri(50, 70) },
                            { color: tintedLight(secondaryAccent.h), position: 100 },
                        ],
                    },
                    meshGradient: {
                        stops: [
                            {
                                color: tintedLight(primaryAccent.h),
                                position: { x: ri(15, 35), y: ri(15, 35) },
                            },
                            {
                                color: tintedLight(secondaryAccent.h),
                                position: { x: ri(55, 80), y: ri(20, 45) },
                            },
                            {
                                color: tintedLight(finishColor.h),
                                position: { x: ri(30, 60), y: ri(60, 85) },
                            },
                            { color: baseLight(), position: { x: ri(70, 90), y: ri(65, 90) } },
                        ],
                        animated: pick([true, false]),
                        speed: rf(0.3, 0.7),
                    },
                },
                typography: {
                    headingColor: { h: fg.h, s: ri(10, 22), l: ri(12, 22) },
                    bodyColor: { h: fg.h, s: ri(5, 15), l: ri(22, 38) },
                    linkColor: { h: primaryAccent.h, s: ri(30, 48), l: ri(40, 55) },
                    linkHoverColor: { h: primaryAccent.h, s: ri(35, 52), l: ri(32, 46) },
                    textShadow: {
                        enabled: false,
                        color: { h: 0, s: 0, l: 0 },
                        x: 0,
                        y: 1,
                        blur: 2,
                    },
                    barrierEffect: {
                        enabled: false,
                        type: 'shadow',
                        color: { h: fg.h, s: 10, l: 20 },
                        intensity: 0.3,
                    },
                },
                components: {
                    navbar: {
                        background: { h: bg.h, s: ri(5, 12), l: ri(96, 99) },
                        backgroundOpacity: rf(0.78, 0.94),
                        blur: ri(18, 34),
                        text: fg,
                        borderColor: { h: bg.h, s: ri(8, 15), l: ri(85, 92) },
                        borderGlow: pick([true, false]),
                        borderGlowColor: { h: primaryAccent.h, s: ri(15, 28), l: ri(72, 85) },
                    },
                    footer: {
                        background: { h: fg.h, s: ri(8, 18), l: ri(12, 22) },
                        backgroundOpacity: rf(0.93, 1.0),
                        text: { h: bg.h, s: ri(5, 12), l: ri(85, 95) },
                        borderColor: { h: fg.h, s: ri(5, 12), l: ri(25, 35) },
                    },
                    sidebar: {
                        background: { h: bg.h, s: ri(4, 10), l: ri(95, 99) },
                        backgroundOpacity: rf(0.85, 0.95),
                        text: fg,
                        activeItem: primaryAccent,
                    },
                    cards: {
                        background: { h: bg.h, s: ri(4, 12), l: ri(96, 99) },
                        backgroundOpacity: rf(0.72, 0.9),
                        text: fg,
                        borderColor: { h: bg.h, s: ri(6, 14), l: ri(85, 92) },
                        borderGlow: pick([true, false]),
                        borderGlowColor: { h: primaryAccent.h, s: ri(18, 32), l: ri(74, 86) },
                        barrierShadow: {
                            enabled: true,
                            color: { h: primaryAccent.h, s: ri(8, 18), l: ri(42, 58) },
                            spread: ri(2, 5),
                            blur: ri(18, 38),
                        },
                    },
                },
                stateful: {
                    hover: {
                        brightness: rf(1.02, 1.06),
                        scale: rf(1.01, 1.025),
                    },
                    active: {
                        brightness: rf(0.95, 0.98),
                        scale: rf(0.98, 0.995),
                    },
                    focus: {
                        ringColor: { h: primaryAccent.h, s: ri(25, 42), l: ri(62, 76) },
                        ringWidth: pick([1, 2]),
                        ringOffset: pick([1, 2, 3]),
                    },
                },
                premiumBackground: {
                    colorLight: tintedLight(primaryAccent.h),
                    colorMid: { h: secondaryAccent.h, s: ri(10, 22), l: ri(78, 88) },
                    colorDark: { h: fg.h, s: ri(10, 20), l: ri(18, 30) },
                    colorWarm: { h: finishColor.h, s: ri(25, 42), l: ri(65, 78) },
                    fallbackGradient: {
                        from: tintedLight(primaryAccent.h),
                        via: baseLight(),
                        to: tintedLight(secondaryAccent.h),
                    },
                    opacity: rf(0.5, 0.72),
                },
            };
            return randomized;
        });
        setActivePresetId('custom');
    }, [isEditMode]);

    const refreshPresets = useCallback(async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/settings/theme-presets`);
            if (res.ok) {
                const json = await res.json();
                if (json.success && Array.isArray(json.data)) {
                    const items: PresetListItem[] = json.data.map(
                        (p: {
                            presetId: string;
                            name: string;
                            description: string;
                            isBuiltin: boolean;
                            config: ThemeConfig;
                        }) => ({
                            id: p.presetId,
                            name: p.name,
                            description: p.description,
                            isBuiltin: p.isBuiltin,
                        })
                    );
                    setPresets(items);
                    backendPresetsCache.clear();
                    for (const p of json.data) {
                        backendPresetsCache.set(p.presetId, p.config as ThemeConfig);
                    }
                }
            }
        } catch {
            // silent
        }
    }, []);

    const saveCurrentAsPreset = useCallback(
        async (presetId: string, name: string, description?: string): Promise<boolean> => {
            const themeToSave = isEditMode ? draftTheme : theme;
            try {
                const res = await fetch(`${API_BASE_URL}/settings/theme-presets`, {
                    method: 'POST',
                    headers: getAuthHeaders(),
                    body: JSON.stringify({ presetId, name, description, config: themeToSave }),
                });
                if (res.ok) {
                    await refreshPresets();
                    setActivePresetId(presetId);
                    return true;
                }
                return false;
            } catch {
                return false;
            }
        },
        [theme, draftTheme, isEditMode, refreshPresets]
    );

    const updatePresetOnBackend = useCallback(
        async (presetId: string): Promise<boolean> => {
            const themeToSave = isEditMode ? draftTheme : theme;
            try {
                const res = await fetch(`${API_BASE_URL}/settings/theme-presets/${presetId}`, {
                    method: 'PUT',
                    headers: getAuthHeaders(),
                    body: JSON.stringify({ config: themeToSave }),
                });
                if (res.ok) {
                    backendPresetsCache.set(presetId, structuredClone(themeToSave));
                    return true;
                }
                return false;
            } catch {
                return false;
            }
        },
        [theme, draftTheme, isEditMode]
    );

    // ── Edit Mode: draft/commit lifecycle ──
    const enterEditMode = useCallback(() => {
        // Snapshot the current committed theme so we can restore on discard
        committedThemeRef.current = structuredClone(theme);
        committedPresetRef.current = activePresetId;
        setDraftTheme(structuredClone(theme));
        setIsEditMode(true);
        console.log('[ThemeConfig] Entered edit mode');
    }, [theme, activePresetId]);

    const exitEditMode = useCallback((discard = false) => {
        if (discard) {
            // Restore committed theme
            setThemeState(committedThemeRef.current);
            setActivePresetId(committedPresetRef.current);
        }
        setIsEditMode(false);
        console.log('[ThemeConfig] Exited edit mode', discard ? '(discarded)' : '(kept)');
    }, []);

    const commitDraftToSite = useCallback(async (): Promise<boolean> => {
        const previousTheme = structuredClone(committedThemeRef.current);
        const previousPresetId = committedPresetRef.current;
        let presetIdToActivate = activePresetId;

        try {
            if (!presetIdToActivate || presetIdToActivate === 'custom') {
                const customPresetId = 'custom-live';
                const customPresetName = 'Custom Live Theme';

                const updateRes = await fetch(
                    `${API_BASE_URL}/settings/theme-presets/${customPresetId}`,
                    {
                        method: 'PUT',
                        headers: getAuthHeaders(),
                        body: JSON.stringify({
                            name: customPresetName,
                            description: 'Auto-saved from Theme Editor commit',
                            config: draftTheme,
                        }),
                    }
                );

                if (!updateRes.ok) {
                    const createRes = await fetch(`${API_BASE_URL}/settings/theme-presets`, {
                        method: 'POST',
                        headers: getAuthHeaders(),
                        body: JSON.stringify({
                            presetId: customPresetId,
                            name: customPresetName,
                            description: 'Auto-saved from Theme Editor commit',
                            config: draftTheme,
                        }),
                    });

                    if (!createRes.ok) {
                        throw new Error(
                            `Failed to persist custom preset (HTTP ${createRes.status})`
                        );
                    }
                }

                presetIdToActivate = customPresetId;
                await refreshPresets();
            } else {
                const updatePresetRes = await fetch(
                    `${API_BASE_URL}/settings/theme-presets/${presetIdToActivate}`,
                    {
                        method: 'PUT',
                        headers: getAuthHeaders(),
                        body: JSON.stringify({ config: draftTheme }),
                    }
                );

                if (!updatePresetRes.ok) {
                    throw new Error(
                        `Failed to update preset "${presetIdToActivate}" (HTTP ${updatePresetRes.status})`
                    );
                }

                backendPresetsCache.set(presetIdToActivate, structuredClone(draftTheme));
            }

            const activeRes = await fetch(`${API_BASE_URL}/settings/theme-presets/active`, {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify({ presetId: presetIdToActivate }),
            });

            if (!activeRes.ok) {
                throw new Error(`Failed to set active preset (HTTP ${activeRes.status})`);
            }

            // Apply draft only after backend confirms persistence
            setThemeState(structuredClone(draftTheme));
            setActivePresetId(presetIdToActivate);
            committedThemeRef.current = structuredClone(draftTheme);
            committedPresetRef.current = presetIdToActivate;

            console.log('[ThemeConfig] Draft committed to site');
            return true;
        } catch (error) {
            // Keep frontend in sync with backend by rolling back optimistic state
            setThemeState(previousTheme);
            setActivePresetId(previousPresetId);
            committedThemeRef.current = previousTheme;
            committedPresetRef.current = previousPresetId;

            const message = error instanceof Error ? error.message : 'Unknown error';
            console.warn(`[ThemeConfig] Failed to commit draft: ${message}`);
            return false;
        }
    }, [draftTheme, activePresetId, refreshPresets]);

    // Compute isDraftDirty: true when draft differs from committed theme
    const isDraftDirty = useMemo(() => {
        if (!isEditMode) return false;
        return JSON.stringify(draftTheme) !== JSON.stringify(committedThemeRef.current);
    }, [isEditMode, draftTheme]);

    // Broadcast draft theme to iframe preview when in edit mode
    const draftBroadcastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => {
        if (!isEditMode) return;

        if (draftBroadcastTimerRef.current) {
            clearTimeout(draftBroadcastTimerRef.current);
        }

        draftBroadcastTimerRef.current = setTimeout(() => {
            const message: ThemeBridgeMessage = {
                type: 'THEME_UPDATE',
                payload: draftTheme,
                timestamp: Date.now(),
                source: 'theme-editor',
            };

            // Broadcast via BroadcastChannel (same-origin)
            broadcastChannelRef.current?.postMessage(message);

            // Broadcast to child iframes via postMessage
            const iframes = document.querySelectorAll('iframe');
            iframes.forEach((iframe) => {
                try {
                    iframe.contentWindow?.postMessage(message, window.location.origin);
                } catch {
                    // Cross-origin iframe, skip
                }
            });
        }, 16); // ~60fps debounce

        return () => {
            if (draftBroadcastTimerRef.current) {
                clearTimeout(draftBroadcastTimerRef.current);
            }
        };
    }, [isEditMode, draftTheme]);

    const deletePresetFn = useCallback(
        async (presetId: string): Promise<boolean> => {
            try {
                const res = await fetch(`${API_BASE_URL}/settings/theme-presets/${presetId}`, {
                    method: 'DELETE',
                    headers: getAuthHeaders(),
                });
                if (res.ok) {
                    backendPresetsCache.delete(presetId);
                    await refreshPresets();
                    if (activePresetId === presetId) {
                        resetToDefault();
                    }
                    return true;
                }
                return false;
            } catch {
                return false;
            }
        },
        [activePresetId, refreshPresets, resetToDefault]
    );

    // When in edit mode, expose draftTheme as 'theme' so all panels read draft values.
    // The raw committed theme state is still used for CSS injection + localStorage.
    const displayTheme = isEditMode ? draftTheme : theme;

    const value = useMemo<ThemeConfigContextValue>(
        () => ({
            theme: displayTheme,
            draftTheme,
            isDraftDirty,
            isEditMode,
            activePresetId,
            presets,
            presetsLoading,
            setTheme,
            updateTheme,
            applyPreset,
            resetToDefault,
            exportTheme,
            importTheme,
            saveCurrentAsPreset,
            updatePresetOnBackend,
            deletePreset: deletePresetFn,
            refreshPresets,
            randomizeTheme,
            enterEditMode,
            exitEditMode,
            commitDraftToSite,
        }),
        [
            displayTheme,
            draftTheme,
            isDraftDirty,
            isEditMode,
            activePresetId,
            presets,
            presetsLoading,
            setTheme,
            updateTheme,
            applyPreset,
            resetToDefault,
            exportTheme,
            importTheme,
            saveCurrentAsPreset,
            updatePresetOnBackend,
            deletePresetFn,
            refreshPresets,
            randomizeTheme,
            enterEditMode,
            exitEditMode,
            commitDraftToSite,
        ]
    );

    return <ThemeConfigContext.Provider value={value}>{children}</ThemeConfigContext.Provider>;
}

export function useThemeConfig(): ThemeConfigContextValue {
    const ctx = useContext(ThemeConfigContext);
    if (!ctx) {
        throw new Error('useThemeConfig must be used within a ThemeConfigProvider');
    }
    return ctx;
}
