/**
 * Custom Uploaded Fonts Loader
 *
 * Map display names to public font file URLs (expected .woff2). To add a custom
 * uploaded font, place the font file in `public/fonts/` and add the mapping
 * here. The loader will attempt to use the FontFace API to load and register
 * the font for preview and runtime usage.
 */

import { logger } from '@/lib/client-logger';

export const CUSTOM_UPLOADED_FONTS: Record<string, string> = {
    // Add mappings only when files physically exist in public/fonts
};

type CustomFontsWindow = Window & {
    __loadedCustomFonts?: Record<string, boolean>;
};

export async function loadCustomFontByName(name: string): Promise<void> {
    if (typeof window === 'undefined') return;
    const url = CUSTOM_UPLOADED_FONTS[name];
    if (!url) return;

    // Keep track of loaded fonts to avoid re-loading
    const win = window as CustomFontsWindow;
    win.__loadedCustomFonts = win.__loadedCustomFonts || {};
    if (win.__loadedCustomFonts[name]) return;

    try {
        // Use FontFace API when available
        if ('FontFace' in window) {
            const face = new FontFace(name, `url(${url}) format('woff2')`, {});
            await face.load();
            document.fonts.add(face);
            win.__loadedCustomFonts[name] = true;
            await document.fonts.ready;
            return;
        }

        // Fallback: inject @font-face rule
        const styleId = `custom-font-${name.replace(/\s+/g, '-').toLowerCase()}`;
        if (document.getElementById(styleId)) {
            win.__loadedCustomFonts[name] = true;
            return;
        }

        const style = document.createElement('style');
        style.id = styleId;
        style.innerHTML = `@font-face { font-family: '${name}'; src: url('${url}') format('woff2'); font-display: swap; }`;
        document.head.appendChild(style);
        win.__loadedCustomFonts[name] = true;
        await document.fonts.ready;
    } catch (err) {
        // Non-fatal — preview will use fallback stack
        logger.warn('Failed to load custom font', { fontName: name, error: err });
    }
}

export function isCustomFontAvailable(name: string): boolean {
    return Boolean(CUSTOM_UPLOADED_FONTS[name]);
}
