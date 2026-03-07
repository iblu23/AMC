/**
 * Font Configuration — Single Source of Truth
 * Used by: FontSettingsContext, FontManager, Backend settingsController
 */

export interface FontConfig {
    headingFont: string;
    bodyFont: string;
    accentFont: string;
    headingWeight: string;
    bodyWeight: string;
    headingLineHeight: string;
    bodyLineHeight: string;
    baseFontSize: string;
    scaleRatio: string;
    googleFontsUrl: string;
}

type PartialFontConfig = Partial<Record<keyof FontConfig, unknown>>;

export type FontSlot = 'heading' | 'body' | 'accent';

export const FONT_SETTINGS_REFRESH_EVENT = 'amc:font-settings-updated';
export const FONT_SETTINGS_REFRESH_STORAGE_KEY = 'amc-font-settings-updated-at';

export const DEFAULT_FONT_FAMILIES = {
    heading: 'Playfair Display',
    body: 'Lato',
    accent: 'Cormorant',
} as const;

export const BUNDLED_FONT_VARIABLES: Record<FontSlot, string> = {
    heading: '--font-playfair-display',
    body: '--font-lato',
    accent: '--font-cormorant',
};

export const DEFAULT_FONT_CONFIG: FontConfig = {
    headingFont: DEFAULT_FONT_FAMILIES.heading,
    bodyFont: DEFAULT_FONT_FAMILIES.body,
    accentFont: DEFAULT_FONT_FAMILIES.accent,
    headingWeight: '600',
    bodyWeight: '400',
    headingLineHeight: '1.2',
    bodyLineHeight: '1.6',
    baseFontSize: '16',
    scaleRatio: '1.25',
    googleFontsUrl: buildGoogleFontsUrl(
        DEFAULT_FONT_FAMILIES.heading,
        DEFAULT_FONT_FAMILIES.body,
        DEFAULT_FONT_FAMILIES.accent
    ),
};

function ensureString(value: unknown, fallback: string): string {
    if (typeof value !== 'string') {
        if (typeof value === 'number' && Number.isFinite(value)) {
            return String(value);
        }
        return fallback;
    }

    const normalized = value.trim();
    return normalized.length > 0 ? normalized : fallback;
}

export function normalizeFontConfig(raw: unknown): FontConfig {
    const config = (raw && typeof raw === 'object' ? raw : {}) as PartialFontConfig;

    const headingFont = ensureString(config.headingFont, DEFAULT_FONT_CONFIG.headingFont);
    const bodyFont = ensureString(config.bodyFont, DEFAULT_FONT_CONFIG.bodyFont);
    const accentFont = ensureString(config.accentFont, DEFAULT_FONT_CONFIG.accentFont);
    const headingWeight = ensureString(config.headingWeight, DEFAULT_FONT_CONFIG.headingWeight);
    const bodyWeight = ensureString(config.bodyWeight, DEFAULT_FONT_CONFIG.bodyWeight);
    const headingLineHeight = ensureString(
        config.headingLineHeight,
        DEFAULT_FONT_CONFIG.headingLineHeight
    );
    const bodyLineHeight = ensureString(config.bodyLineHeight, DEFAULT_FONT_CONFIG.bodyLineHeight);
    const baseFontSize = ensureString(config.baseFontSize, DEFAULT_FONT_CONFIG.baseFontSize);
    const scaleRatio = ensureString(config.scaleRatio, DEFAULT_FONT_CONFIG.scaleRatio);
    const fallbackGoogleFontsUrl = buildGoogleFontsUrl(headingFont, bodyFont, accentFont);
    const googleFontsUrl = ensureString(config.googleFontsUrl, fallbackGoogleFontsUrl);

    return {
        headingFont,
        bodyFont,
        accentFont,
        headingWeight,
        bodyWeight,
        headingLineHeight,
        bodyLineHeight,
        baseFontSize,
        scaleRatio,
        googleFontsUrl,
    };
}

/** Popular Google Fonts for the admin font picker */
export const GOOGLE_FONTS: string[] = [
    /* Sans / System */
    'Inter',
    'Open Sans',
    'Roboto',
    'Lato',
    'Montserrat',
    'Poppins',
    'Raleway',
    'Source Sans 3',
    'Nunito',
    'Work Sans',
    'DM Sans',
    'Outfit',
    'Plus Jakarta Sans',
    'Josefin Sans',
    'Quicksand',
    'Cabin',
    'Karla',
    'Rubik',
    'Manrope',
    'Space Grotesk',
    'Sora',
    'Quattrocento Sans',

    /* Elegant Serifs / Display (luxury & editorial) */
    'Playfair Display',
    'Merriweather',
    'Libre Baskerville',
    'EB Garamond',
    'Lora',
    'Crimson Text',
    'Bitter',
    'Prata',
    'Cinzel',
    'Cinzel Decorative',
    'Spectral',
    'Vollkorn',
    'Cardo',
    'Bodoni Moda',
    'Faustina',
    'Alegreya',
    'Alegreya SC',
    'Alegreya Sans',
    'Poltawski Nowy',
    'Playfair Display SC',
    'Cormorant',
    'Roboto Slab',
    'Noto Serif',
    'Tinos',
    'Arvo',
    'Gentium Book Basic',
    'Quattrocento',

    /* Refined Script & Accent fonts for luxury touches */
    'Great Vibes',
    'Allura',
    'Dancing Script',
    'Satisfy',
    'Parisienne',

    /* Utility / geometric sans for clean modern luxury */
    'Bebas Neue',
    'Archivo',
    'Fira Sans',
    'Istok Web',
    'Hind',
    'Mulish',

    /* Decorative / Non-Google (display-only names for admin picker) */
    'Paris Signature',
    'Bright Charm',
    'Aurora Moonlight',
    'Glamor',
    'Beverly',
    'Antic Didone',
];

export const FONT_WEIGHTS: { value: string; label: string }[] = [
    { value: '300', label: 'Light (300)' },
    { value: '400', label: 'Regular (400)' },
    { value: '500', label: 'Medium (500)' },
    { value: '600', label: 'Semi Bold (600)' },
    { value: '700', label: 'Bold (700)' },
    { value: '800', label: 'Extra Bold (800)' },
    { value: '900', label: 'Black (900)' },
];

export const LINE_HEIGHT_OPTIONS: { value: string; label: string }[] = [
    { value: '1', label: 'Tight (1.0)' },
    { value: '1.1', label: 'Compact (1.1)' },
    { value: '1.2', label: 'Heading (1.2)' },
    { value: '1.3', label: 'Snug (1.3)' },
    { value: '1.4', label: 'Normal (1.4)' },
    { value: '1.5', label: 'Relaxed (1.5)' },
    { value: '1.6', label: 'Loose (1.6)' },
    { value: '1.75', label: 'Very Loose (1.75)' },
    { value: '2', label: 'Double (2.0)' },
];

/**
 * Build optimized Google Fonts URL with variable font weights
 */
export function buildGoogleFontsUrl(heading: string, body: string, accent: string): string {
    const fonts = new Set([heading, body, accent]);
    const families = Array.from(fonts)
        .map((f) => `family=${f.replace(/ /g, '+')}:wght@300;400;500;600;700`)
        .join('&');
    return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}

/**
 * Calculate type scale sizes based on base size and ratio
 */
export function calculateTypeScale(baseFontSize: string, scaleRatio: string) {
    const base = parseFloat(baseFontSize);
    const scale = parseFloat(scaleRatio);
    return {
        h1: (base * Math.pow(scale, 4)).toFixed(1),
        h2: (base * Math.pow(scale, 3)).toFixed(1),
        h3: (base * Math.pow(scale, 2)).toFixed(1),
        h4: (base * Math.pow(scale, 1)).toFixed(1),
        body: base.toFixed(1),
        small: (base / scale).toFixed(1),
    };
}

function normalizeFontName(name: string): string {
    return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function isBundledDefaultFontSet(
    config: Pick<FontConfig, 'headingFont' | 'bodyFont' | 'accentFont'>
): boolean {
    return (
        normalizeFontName(config.headingFont) ===
            normalizeFontName(DEFAULT_FONT_FAMILIES.heading) &&
        normalizeFontName(config.bodyFont) === normalizeFontName(DEFAULT_FONT_FAMILIES.body) &&
        normalizeFontName(config.accentFont) === normalizeFontName(DEFAULT_FONT_FAMILIES.accent)
    );
}

export function resolveConfiguredFontStack(
    slot: FontSlot,
    config: Pick<FontConfig, 'headingFont' | 'bodyFont' | 'accentFont'>
): string {
    if (isBundledDefaultFontSet(config)) {
        const fallback = slot === 'body' ? 'sans-serif' : 'serif';
        return `var(${BUNDLED_FONT_VARIABLES[slot]}), ${fallback}`;
    }

    if (slot === 'body') {
        return `'${config.bodyFont}', '${config.bodyFont} Fallback', sans-serif`;
    }

    if (slot === 'accent') {
        return `'${config.accentFont}', '${config.accentFont} Fallback', serif`;
    }

    return `'${config.headingFont}', '${config.headingFont} Fallback', serif`;
}
