import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { FontConfig } from '../services/adminApi';
import { fetchWithRetry } from '../utils/fetchWithRetry';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const DEFAULT_FONT_CONFIG: FontConfig = {
    headingFont: 'Playfair Display',
    bodyFont: 'Open Sans',
    accentFont: 'Cormorant',
    headingWeight: '600',
    bodyWeight: '400',
    headingLetterSpacing: '-0.025em',
    bodyLetterSpacing: '0',
    headingLineHeight: '1.2',
    bodyLineHeight: '1.6',
    baseFontSize: '16',
    scaleRatio: '1.25',
    googleFontsUrl:
        'https://fonts.googleapis.com/css2?family=Open+Sans:ital,wght@0,300..800;1,300..800&family=PT+Serif:ital,wght@0,400;0,700;1,400;1,700&family=Playfair+Display:ital,wght@0,400..900;1,400..900&family=Cormorant:ital,wght@0,300..700;1,300..700&display=swap',
};

interface FontSettingsContextType {
    config: FontConfig;
    loading: boolean;
    error: string | null;
}

const FontSettingsContext = createContext<FontSettingsContextType | undefined>(undefined);

interface FontSettingsProviderProps {
    children: ReactNode;
}

function applyFontSettings(config: FontConfig) {
    const root = document.documentElement;

    // Unquoted font names — consumed by Tailwind fontFamily via var()
    root.style.setProperty('--font-heading-name', config.headingFont);
    root.style.setProperty('--font-body-name', config.bodyFont);
    root.style.setProperty('--font-accent-name', config.accentFont);

    // Quoted full font-family stacks with metric-matched fallbacks — consumed by CSS font-family rules.
    // The fallback fonts (defined in index.html <style>) use size-adjust to match the real
    // Google Font metrics, preventing visible layout shift during the FOUT swap window.
    root.style.setProperty('--font-heading', `'${config.headingFont}', '${config.headingFont} Fallback', serif`);
    root.style.setProperty('--font-body', `'${config.bodyFont}', '${config.bodyFont} Fallback', sans-serif`);
    root.style.setProperty('--font-accent', `'${config.accentFont}', '${config.accentFont} Fallback', serif`);

    // Weights
    root.style.setProperty('--font-heading-weight', config.headingWeight);
    root.style.setProperty('--font-body-weight', config.bodyWeight);

    // Line heights
    root.style.setProperty('--font-heading-line-height', config.headingLineHeight);
    root.style.setProperty('--font-body-line-height', config.bodyLineHeight);

    // Base size & scale
    root.style.setProperty('--font-base-size', `${config.baseFontSize}px`);
    root.style.setProperty('--font-scale-ratio', config.scaleRatio);

    // Computed type scale
    const base = parseFloat(config.baseFontSize);
    const scale = parseFloat(config.scaleRatio);
    root.style.setProperty('--font-h1-size', `${(base * Math.pow(scale, 5)).toFixed(1)}px`);
    root.style.setProperty('--font-h2-size', `${(base * Math.pow(scale, 4)).toFixed(1)}px`);
    root.style.setProperty('--font-h3-size', `${(base * Math.pow(scale, 3)).toFixed(1)}px`);
    root.style.setProperty('--font-h4-size', `${(base * Math.pow(scale, 2)).toFixed(1)}px`);
    root.style.setProperty('--font-h5-size', `${(base * Math.pow(scale, 1)).toFixed(1)}px`);
    root.style.setProperty('--font-body-size', `${base}px`);
    root.style.setProperty('--font-small-size', `${(base * Math.pow(scale, -1)).toFixed(1)}px`);

    // Google Fonts stylesheet — update the dynamic <link> (or the one from index.html).
    // Guard: only mutate href when the URL actually changed. Comparing via URL
    // normalization avoids the browser re-fetching the same stylesheet (which
    // causes a brief FOUT flash as fonts are re-parsed).
    let link = document.getElementById('google-fonts') as HTMLLinkElement | null;
    if (!link) {
        link = document.createElement('link');
        link.id = 'google-fonts';
        link.rel = 'stylesheet';
        document.head.appendChild(link);
    }
    const targetHref = config.googleFontsUrl;
    // Normalize: link.href is always absolute, targetHref may be relative or absolute
    const currentNormalized = link.getAttribute('href') || '';
    if (currentNormalized !== targetHref) {
        // Ensure the link is active (index.html sets media="print" initially)
        if (link.media === 'print') {
            link.media = 'all';
        }
        link.href = targetHref;
    } else if (link.media === 'print') {
        // Same URL but still deferred — activate it
        link.media = 'all';
    }
}

// Apply defaults synchronously at module load time — before any React render
if (typeof document !== 'undefined' && document.documentElement) {
    applyFontSettings(DEFAULT_FONT_CONFIG);
}

export function FontSettingsProvider({ children }: FontSettingsProviderProps) {
    const [config, setConfig] = useState<FontConfig>(DEFAULT_FONT_CONFIG);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Ensure defaults are applied if synchronous call didn't run
    useEffect(() => {
        if (!document.documentElement.style.getPropertyValue('--font-body')) {
            applyFontSettings(DEFAULT_FONT_CONFIG);
        }
    }, []);

    // Fetch from backend with retry for Neon cold starts
    useEffect(() => {
        const load = async () => {
            try {
                const json = await fetchWithRetry(async () => {
                    const res = await fetch(`${API_BASE_URL}/settings/fonts`);
                    if (!res.ok) throw new Error(`Font settings: HTTP ${res.status}`);
                    return res.json();
                });
                if (json.success && json.data) {
                    setConfig(json.data);
                }
            } catch (err) {
                console.error('Failed to load font settings:', err);
                setError('Failed to load font settings');
                // Defaults remain applied -- no visual breakage
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    // Re-apply whenever config changes (after API load or future live-update)
    useEffect(() => {
        applyFontSettings(config);
    }, [config]);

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
