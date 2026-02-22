/**
 * Custom Uploaded Fonts Loader
 *
 * Map display names to public font file URLs (expected .woff2). To add a custom
 * uploaded font, place the font file in `public/fonts/` and add the mapping
 * here. The loader will attempt to use the FontFace API to load and register
 * the font for preview and runtime usage.
 */

export const CUSTOM_UPLOADED_FONTS: Record<string, string> = {
    'Paris Signature': '/fonts/paris-signature.woff2',
    'Bright Charm': '/fonts/bright-charm.woff2',
    'Aurora Moonlight': '/fonts/aurora-moonlight.woff2',
    Glamor: '/fonts/glamor.woff2',
    Beverly: '/fonts/beverly.woff2',
    'Antic Didone': '/fonts/antic-didone.woff2',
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
        console.warn('Failed to load custom font', name, err);
    }
}

export function isCustomFontAvailable(name: string): boolean {
    return Boolean(CUSTOM_UPLOADED_FONTS[name]);
}
