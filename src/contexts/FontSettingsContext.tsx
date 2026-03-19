import { logger } from '@/lib/client-logger';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
    DEFAULT_FONT_CONFIG,
    FontConfig,
    normalizeFontConfig,
    calculateTypeScale,
    isBundledDefaultFontSet,
    resolveConfiguredFontStack,
    FONT_SETTINGS_REFRESH_EVENT,
    FONT_SETTINGS_REFRESH_STORAGE_KEY,
} from '../config/fonts';
import { loadCustomFontByName, isCustomFontAvailable } from '../lib/customFonts';
import { fetchWithRetry } from '../utils/fetchWithRetry';
import { runtimeEnv } from '../lib/runtimeEnv';

const API_BASE_URL = runtimeEnv.apiUrl;

export type { FontConfig };

interface FontSettingsContextType {
    config: FontConfig;
    loading: boolean;
    error: string | null;
}

const FontSettingsContext = createContext<FontSettingsContextType | undefined>(undefined);

interface FontSettingsProviderProps {
    children: ReactNode;
}

/** Inject font CSS variables into :root */
function applyFontSettings(config: FontConfig) {
    if (typeof window === 'undefined') return;
    const root = document.documentElement;
    const body = document.body;
    const targets: HTMLElement[] = body ? [root, body] : [root];
    const sizes = calculateTypeScale(config.baseFontSize, config.scaleRatio);

    const setVar = (name: string, value: string) => {
        for (const target of targets) {
            target.style.setProperty(name, value);
        }
    };

    // Font family stacks (with metric-matched fallbacks defined in index.html)
    setVar('--font-heading-name', config.headingFont);
    setVar('--font-body-name', config.bodyFont);
    setVar('--font-accent-name', config.accentFont);
    setVar('--font-heading', resolveConfiguredFontStack('heading', config));
    setVar('--font-body', resolveConfiguredFontStack('body', config));
    setVar('--font-accent', resolveConfiguredFontStack('accent', config));

    // Weights & line heights
    setVar('--font-heading-weight', config.headingWeight);
    setVar('--font-body-weight', config.bodyWeight);
    setVar('--font-accent-weight', config.accentWeight);
    setVar('--font-heading-line-height', config.headingLineHeight);
    setVar('--font-body-line-height', config.bodyLineHeight);
    setVar('--font-accent-line-height', config.accentLineHeight);

    // Letter spacing
    setVar('--font-heading-letter-spacing', `${config.headingLetterSpacing}em`);
    setVar('--font-body-letter-spacing', `${config.bodyLetterSpacing}em`);
    setVar('--font-accent-letter-spacing', `${config.accentLetterSpacing}em`);

    // Text transform
    setVar('--font-heading-text-transform', config.headingTextTransform);
    setVar('--font-body-text-transform', config.bodyTextTransform);
    setVar('--font-accent-text-transform', config.accentTextTransform);

    // Paragraph spacing
    setVar('--font-paragraph-spacing', `${config.paragraphSpacing}em`);

    // Type scale
    setVar('--font-h1-size', `${sizes.h1}px`);
    setVar('--font-h2-size', `${sizes.h2}px`);
    setVar('--font-h3-size', `${sizes.h3}px`);
    setVar('--font-h4-size', `${sizes.h4}px`);
    setVar('--font-body-size', `${sizes.body}px`);
    setVar('--font-small-size', `${sizes.small}px`);

    // Update Google Fonts stylesheet only for non-bundled custom fonts
    loadGoogleFonts(config);
    // Attempt to load any uploaded custom fonts (non-blocking)
    try {
        if (isCustomFontAvailable(config.headingFont))
            void loadCustomFontByName(config.headingFont);
        if (isCustomFontAvailable(config.bodyFont)) void loadCustomFontByName(config.bodyFont);
        if (isCustomFontAvailable(config.accentFont)) void loadCustomFontByName(config.accentFont);
    } catch {
        // ignore
    }
}

function usesBundledDefaultFonts(config: FontConfig) {
    return isBundledDefaultFontSet(config);
}

const MANAGED_GOOGLE_FONT_LINK_SELECTOR = 'link[data-font-settings-google="true"]';

function ensureFontPreconnects() {
    if (typeof window === 'undefined') return;

    const preconnects: Array<{ href: string; crossOrigin?: string }> = [
        { href: 'https://fonts.googleapis.com' },
        { href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
    ];

    for (const entry of preconnects) {
        const existing = document.head.querySelector<HTMLLinkElement>(
            `link[rel="preconnect"][href="${entry.href}"]`
        );

        if (existing) continue;

        const link = document.createElement('link');
        link.rel = 'preconnect';
        link.href = entry.href;
        if (entry.crossOrigin) {
            link.crossOrigin = entry.crossOrigin;
        }
        document.head.appendChild(link);
    }
}

function loadGoogleFonts(config: FontConfig) {
    if (typeof window === 'undefined') return;

    ensureFontPreconnects();

    let link = document.head.querySelector<HTMLLinkElement>(MANAGED_GOOGLE_FONT_LINK_SELECTOR);

    if (!link) {
        const legacyLink = document.getElementById('google-fonts') as HTMLLinkElement | null;
        if (legacyLink && legacyLink.parentElement === document.head) {
            legacyLink.setAttribute('data-font-settings-google', 'true');
            link = legacyLink;
        }
    }

    if (usesBundledDefaultFonts(config)) {
        if (link) {
            link.disabled = true;
            link.setAttribute('href', '');
        }
        return;
    }

    if (!link) {
        link = document.createElement('link');
        link.id = 'google-fonts';
        link.rel = 'stylesheet';
        link.setAttribute('data-font-settings-google', 'true');
        document.head.appendChild(link);
    }

    if (link.disabled) {
        link.disabled = false;
    }

    const currentHref = link.getAttribute('href') || '';
    if (currentHref !== config.googleFontsUrl) {
        link.media = 'print';
        link.onload = () => {
            if (link) {
                link.media = 'all';
            }
        };
        link.href = config.googleFontsUrl;
    } else if (link.media === 'print') {
        link.media = 'all';
    }
}

export function FontSettingsProvider({ children }: FontSettingsProviderProps) {
    const [config, setConfig] = useState<FontConfig>(DEFAULT_FONT_CONFIG);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Apply defaults immediately (client-side only)
    useEffect(() => {
        if (typeof window === 'undefined') return;
        applyFontSettings(config);
    }, [config]);

    // Fetch custom settings from backend
    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            try {
                const json = await fetchWithRetry(async () => {
                    const res = await fetch(`${API_BASE_URL}/settings/fonts`, {
                        cache: 'no-store',
                    });
                    if (!res.ok) throw new Error(`HTTP ${res.status}`);
                    return res.json();
                });

                if (cancelled) {
                    return;
                }

                if (json.success && json.data) {
                    setConfig(normalizeFontConfig(json.data));
                } else {
                    setConfig(DEFAULT_FONT_CONFIG);
                }

                setError(null);
            } catch {
                if (!cancelled) {
                    logger.warn('Font settings fetch failed, using defaults');
                    setError('Failed to load font settings');
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        const handleRefresh = () => {
            setLoading(true);
            void load();
        };

        const handleStorage = (event: StorageEvent) => {
            if (event.key === FONT_SETTINGS_REFRESH_STORAGE_KEY) {
                handleRefresh();
            }
        };

        void load();
        window.addEventListener(FONT_SETTINGS_REFRESH_EVENT, handleRefresh);
        window.addEventListener('storage', handleStorage);

        return () => {
            cancelled = true;
            window.removeEventListener(FONT_SETTINGS_REFRESH_EVENT, handleRefresh);
            window.removeEventListener('storage', handleStorage);
        };
    }, []);

    return (
        <FontSettingsContext.Provider value={{ config, loading, error }}>
            {children}
        </FontSettingsContext.Provider>
    );
}

export function useFontSettings() {
    const ctx = useContext(FontSettingsContext);
    if (!ctx) throw new Error('useFontSettings must be used within FontSettingsProvider');
    return ctx;
}
