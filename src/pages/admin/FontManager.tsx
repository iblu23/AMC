import { useState, useEffect, useCallback } from 'react';
import { adminApi, FontConfig } from '../../services/adminApi';
import {
    Type,
    RotateCcw,
    Save,
    Eye,
    ChevronDown,
    ChevronUp,
    AlertCircle,
    Check,
} from 'lucide-react';

const GOOGLE_FONTS = [
    'Open Sans',
    'Inter',
    'Playfair Display',
    'PT Serif',
    'Cormorant',
    'Roboto',
    'Lato',
    'Montserrat',
    'Poppins',
    'Raleway',
    'Merriweather',
    'Source Sans 3',
    'Nunito',
    'Work Sans',
    'DM Sans',
    'Outfit',
    'Plus Jakarta Sans',
    'Crimson Text',
    'Libre Baskerville',
    'EB Garamond',
    'Lora',
    'Bitter',
    'Josefin Sans',
    'Quicksand',
    'Cabin',
    'Karla',
    'Rubik',
    'Manrope',
    'Space Grotesk',
    'Sora',
];

const FONT_WEIGHTS = [
    { value: '300', label: 'Light (300)' },
    { value: '400', label: 'Regular (400)' },
    { value: '500', label: 'Medium (500)' },
    { value: '600', label: 'Semi Bold (600)' },
    { value: '700', label: 'Bold (700)' },
    { value: '800', label: 'Extra Bold (800)' },
    { value: '900', label: 'Black (900)' },
];

const LETTER_SPACING_OPTIONS = [
    { value: '-0.05em', label: 'Tight (-0.05em)' },
    { value: '-0.025em', label: 'Slightly Tight (-0.025em)' },
    { value: '0', label: 'Normal (0)' },
    { value: '0.025em', label: 'Slightly Wide (0.025em)' },
    { value: '0.05em', label: 'Wide (0.05em)' },
    { value: '0.1em', label: 'Very Wide (0.1em)' },
];

const LINE_HEIGHT_OPTIONS = [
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

const DEFAULT_CONFIG: FontConfig = {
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

function buildGoogleFontsUrl(config: FontConfig): string {
    const fonts = new Set([config.headingFont, config.bodyFont, config.accentFont]);
    const families = Array.from(fonts)
        .map((f) => `family=${f.replace(/ /g, '+')}:wght@300;400;500;600;700;800;900`)
        .join('&');
    return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}

interface SectionProps {
    title: string;
    icon: React.ReactNode;
    defaultOpen?: boolean;
    children: React.ReactNode;
}

function CollapsibleSection({ title, icon, defaultOpen = true, children }: SectionProps) {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <button
                onClick={() => setOpen(!open)}
                className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
            >
                <div className="flex items-center gap-3">
                    {icon}
                    <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
                </div>
                {open ? (
                    <ChevronUp className="w-5 h-5 text-gray-400" />
                ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                )}
            </button>
            {open && <div className="px-6 pb-6 border-t border-gray-100 pt-4">{children}</div>}
        </div>
    );
}

interface SelectFieldProps {
    label: string;
    value: string;
    options: { value: string; label: string }[] | string[];
    onChange: (value: string) => void;
    previewFont?: boolean;
}

function SelectField({ label, value, options, onChange, previewFont }: SelectFieldProps) {
    return (
        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white text-gray-900"
                style={previewFont ? { fontFamily: value } : undefined}
            >
                {options.map((opt) => {
                    const val = typeof opt === 'string' ? opt : opt.value;
                    const lbl = typeof opt === 'string' ? opt : opt.label;
                    return (
                        <option
                            key={val}
                            value={val}
                            style={previewFont ? { fontFamily: val } : undefined}
                        >
                            {lbl}
                        </option>
                    );
                })}
            </select>
        </div>
    );
}

interface RangeFieldProps {
    label: string;
    value: string;
    min: number;
    max: number;
    step: number;
    unit?: string;
    onChange: (value: string) => void;
}

function RangeField({ label, value, min, max, step, unit = '', onChange }: RangeFieldProps) {
    return (
        <div>
            <div className="flex items-center justify-between mb-1">
                <label className="text-sm font-medium text-gray-700">{label}</label>
                <span className="text-sm text-purple-600 font-mono">
                    {value}
                    {unit}
                </span>
            </div>
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={parseFloat(value)}
                onChange={(e) => onChange(e.target.value)}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
            />
        </div>
    );
}

export default function FontManager() {
    const [config, setConfig] = useState<FontConfig>(DEFAULT_CONFIG);
    const [savedConfig, setSavedConfig] = useState<FontConfig>(DEFAULT_CONFIG);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showPreview, setShowPreview] = useState(true);
    const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(
        null
    );

    const hasChanges = JSON.stringify(config) !== JSON.stringify(savedConfig);

    const loadFontSettings = useCallback(async () => {
        try {
            setLoading(true);
            const response = await adminApi.getFontSettings();
            if (response.data) {
                setConfig(response.data);
                setSavedConfig(response.data);
            }
        } catch (error) {
            console.error('Failed to load font settings:', error);
            setStatus({ type: 'error', message: 'Nie udało się załadować ustawień czcionek' });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadFontSettings();
    }, [loadFontSettings]);

    // Load Google Fonts for preview
    useEffect(() => {
        const url = buildGoogleFontsUrl(config);
        const existingLink = document.getElementById('font-manager-preview-fonts');
        if (existingLink) {
            (existingLink as HTMLLinkElement).href = url;
        } else {
            const link = document.createElement('link');
            link.id = 'font-manager-preview-fonts';
            link.rel = 'stylesheet';
            link.href = url;
            document.head.appendChild(link);
        }
    }, [config.headingFont, config.bodyFont, config.accentFont]);

    const updateConfig = (key: keyof FontConfig, value: string) => {
        setConfig((prev) => {
            const updated = { ...prev, [key]: value };
            // Auto-update Google Fonts URL when fonts change
            if (key === 'headingFont' || key === 'bodyFont' || key === 'accentFont') {
                updated.googleFontsUrl = buildGoogleFontsUrl(updated);
            }
            return updated;
        });
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            setStatus(null);
            const response = await adminApi.updateFontSettings(config);
            if (response.data) {
                setSavedConfig(response.data);
                setConfig(response.data);
            }
            setStatus({ type: 'success', message: 'Ustawienia czcionek zapisane pomyślnie' });
            setTimeout(() => setStatus(null), 3000);
        } catch (error) {
            console.error('Failed to save font settings:', error);
            setStatus({ type: 'error', message: 'Nie udało się zapisać ustawień czcionek' });
        } finally {
            setSaving(false);
        }
    };

    const handleReset = async () => {
        if (!window.confirm('Czy na pewno chcesz przywrócić domyślne ustawienia czcionek?')) {
            return;
        }
        try {
            setSaving(true);
            setStatus(null);
            const response = await adminApi.resetFontSettings();
            if (response.data) {
                setConfig(response.data);
                setSavedConfig(response.data);
            }
            setStatus({
                type: 'success',
                message: 'Ustawienia czcionek przywrócone do domyślnych',
            });
            setTimeout(() => setStatus(null), 3000);
        } catch (error) {
            console.error('Failed to reset font settings:', error);
            setStatus({
                type: 'error',
                message: 'Nie udało się przywrócić domyślnych ustawień',
            });
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-600"></div>
            </div>
        );
    }

    const scale = parseFloat(config.scaleRatio);
    const base = parseFloat(config.baseFontSize);
    const sizes = {
        h1: (base * Math.pow(scale, 5)).toFixed(1),
        h2: (base * Math.pow(scale, 4)).toFixed(1),
        h3: (base * Math.pow(scale, 3)).toFixed(1),
        h4: (base * Math.pow(scale, 2)).toFixed(1),
        h5: (base * Math.pow(scale, 1)).toFixed(1),
        body: base.toFixed(1),
        small: (base * Math.pow(scale, -1)).toFixed(1),
    };

    return (
        <div>
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">Edytor Czcionek</h2>
                    <p className="text-sm text-gray-500 mt-1">
                        Zarządzaj typografią strony internetowej
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setShowPreview(!showPreview)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
                            showPreview
                                ? 'bg-purple-50 border-purple-300 text-purple-700'
                                : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50'
                        }`}
                    >
                        <Eye className="w-4 h-4" />
                        Podgląd
                    </button>
                    <button
                        onClick={handleReset}
                        disabled={saving}
                        className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                    >
                        <RotateCcw className="w-4 h-4" />
                        Resetuj
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={saving || !hasChanges}
                        className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Save className="w-4 h-4" />
                        {saving ? 'Zapisywanie...' : 'Zapisz'}
                    </button>
                </div>
            </div>

            {/* Status message */}
            {status && (
                <div
                    className={`flex items-center gap-2 px-4 py-3 rounded-lg mb-6 ${
                        status.type === 'success'
                            ? 'bg-green-50 text-green-700 border border-green-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                >
                    {status.type === 'success' ? (
                        <Check className="w-5 h-5" />
                    ) : (
                        <AlertCircle className="w-5 h-5" />
                    )}
                    {status.message}
                </div>
            )}

            {/* Unsaved changes indicator */}
            {hasChanges && (
                <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg mb-6">
                    <AlertCircle className="w-4 h-4" />
                    <span className="text-sm">Masz niezapisane zmiany</span>
                </div>
            )}

            <div className={`grid gap-6 ${showPreview ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
                {/* Settings Column */}
                <div className="space-y-6">
                    {/* Font Families */}
                    <CollapsibleSection
                        title="Rodziny czcionek"
                        icon={<Type className="w-5 h-5 text-purple-600" />}
                    >
                        <div className="space-y-4">
                            <SelectField
                                label="Czcionka nagłówków"
                                value={config.headingFont}
                                options={GOOGLE_FONTS}
                                onChange={(v) => updateConfig('headingFont', v)}
                                previewFont
                            />
                            <SelectField
                                label="Czcionka tekstu"
                                value={config.bodyFont}
                                options={GOOGLE_FONTS}
                                onChange={(v) => updateConfig('bodyFont', v)}
                                previewFont
                            />
                            <SelectField
                                label="Czcionka akcentowa"
                                value={config.accentFont}
                                options={GOOGLE_FONTS}
                                onChange={(v) => updateConfig('accentFont', v)}
                                previewFont
                            />
                        </div>
                    </CollapsibleSection>

                    {/* Font Weights */}
                    <CollapsibleSection
                        title="Grubość czcionek"
                        icon={<Type className="w-5 h-5 text-blue-600" />}
                        defaultOpen={false}
                    >
                        <div className="space-y-4">
                            <SelectField
                                label="Grubość nagłówków"
                                value={config.headingWeight}
                                options={FONT_WEIGHTS}
                                onChange={(v) => updateConfig('headingWeight', v)}
                            />
                            <SelectField
                                label="Grubość tekstu"
                                value={config.bodyWeight}
                                options={FONT_WEIGHTS}
                                onChange={(v) => updateConfig('bodyWeight', v)}
                            />
                        </div>
                    </CollapsibleSection>

                    {/* Spacing & Line Height */}
                    <CollapsibleSection
                        title="Odstępy i interlinia"
                        icon={<Type className="w-5 h-5 text-green-600" />}
                        defaultOpen={false}
                    >
                        <div className="space-y-4">
                            <SelectField
                                label="Odstęp liter nagłówków"
                                value={config.headingLetterSpacing}
                                options={LETTER_SPACING_OPTIONS}
                                onChange={(v) => updateConfig('headingLetterSpacing', v)}
                            />
                            <SelectField
                                label="Odstęp liter tekstu"
                                value={config.bodyLetterSpacing}
                                options={LETTER_SPACING_OPTIONS}
                                onChange={(v) => updateConfig('bodyLetterSpacing', v)}
                            />
                            <SelectField
                                label="Interlinia nagłówków"
                                value={config.headingLineHeight}
                                options={LINE_HEIGHT_OPTIONS}
                                onChange={(v) => updateConfig('headingLineHeight', v)}
                            />
                            <SelectField
                                label="Interlinia tekstu"
                                value={config.bodyLineHeight}
                                options={LINE_HEIGHT_OPTIONS}
                                onChange={(v) => updateConfig('bodyLineHeight', v)}
                            />
                        </div>
                    </CollapsibleSection>

                    {/* Scale & Size */}
                    <CollapsibleSection
                        title="Rozmiar i skala"
                        icon={<Type className="w-5 h-5 text-orange-600" />}
                        defaultOpen={false}
                    >
                        <div className="space-y-4">
                            <RangeField
                                label="Bazowy rozmiar czcionki"
                                value={config.baseFontSize}
                                min={12}
                                max={24}
                                step={1}
                                unit="px"
                                onChange={(v) => updateConfig('baseFontSize', v)}
                            />
                            <RangeField
                                label="Współczynnik skali"
                                value={config.scaleRatio}
                                min={1.1}
                                max={1.5}
                                step={0.05}
                                onChange={(v) => updateConfig('scaleRatio', v)}
                            />
                            {/* Computed sizes display */}
                            <div className="bg-gray-50 rounded-lg p-4 mt-2">
                                <p className="text-xs font-medium text-gray-500 uppercase mb-2">
                                    Obliczone rozmiary
                                </p>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                    <span className="text-gray-600">H1:</span>
                                    <span className="font-mono text-gray-900">{sizes.h1}px</span>
                                    <span className="text-gray-600">H2:</span>
                                    <span className="font-mono text-gray-900">{sizes.h2}px</span>
                                    <span className="text-gray-600">H3:</span>
                                    <span className="font-mono text-gray-900">{sizes.h3}px</span>
                                    <span className="text-gray-600">H4:</span>
                                    <span className="font-mono text-gray-900">{sizes.h4}px</span>
                                    <span className="text-gray-600">H5:</span>
                                    <span className="font-mono text-gray-900">{sizes.h5}px</span>
                                    <span className="text-gray-600">Body:</span>
                                    <span className="font-mono text-gray-900">{sizes.body}px</span>
                                    <span className="text-gray-600">Small:</span>
                                    <span className="font-mono text-gray-900">
                                        {sizes.small}px
                                    </span>
                                </div>
                            </div>
                        </div>
                    </CollapsibleSection>

                    {/* Google Fonts URL */}
                    <CollapsibleSection
                        title="Google Fonts URL"
                        icon={<Type className="w-5 h-5 text-red-600" />}
                        defaultOpen={false}
                    >
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                URL (auto-generowany)
                            </label>
                            <textarea
                                value={config.googleFontsUrl}
                                onChange={(e) => updateConfig('googleFontsUrl', e.target.value)}
                                rows={3}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-xs font-mono text-gray-700 bg-gray-50"
                            />
                            <p className="text-xs text-gray-400 mt-1">
                                URL jest automatycznie aktualizowany przy zmianie czcionek. Możesz
                                go też edytować ręcznie.
                            </p>
                        </div>
                    </CollapsibleSection>
                </div>

                {/* Preview Column */}
                {showPreview && (
                    <div className="lg:sticky lg:top-8 lg:self-start">
                        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-6">
                                Podgląd na żywo
                            </h3>

                            {/* Heading preview */}
                            <div className="space-y-4 mb-8">
                                <h1
                                    style={{
                                        fontFamily: `'${config.headingFont}', serif`,
                                        fontWeight: parseInt(config.headingWeight),
                                        letterSpacing: config.headingLetterSpacing,
                                        lineHeight: config.headingLineHeight,
                                        fontSize: `${sizes.h1}px`,
                                    }}
                                    className="text-gray-900"
                                >
                                    Art Medical Center
                                </h1>
                                <h2
                                    style={{
                                        fontFamily: `'${config.headingFont}', serif`,
                                        fontWeight: parseInt(config.headingWeight),
                                        letterSpacing: config.headingLetterSpacing,
                                        lineHeight: config.headingLineHeight,
                                        fontSize: `${sizes.h2}px`,
                                    }}
                                    className="text-gray-800"
                                >
                                    Medycyna Estetyczna
                                </h2>
                                <h3
                                    style={{
                                        fontFamily: `'${config.headingFont}', serif`,
                                        fontWeight: parseInt(config.headingWeight),
                                        letterSpacing: config.headingLetterSpacing,
                                        lineHeight: config.headingLineHeight,
                                        fontSize: `${sizes.h3}px`,
                                    }}
                                    className="text-gray-700"
                                >
                                    Nasze Zabiegi
                                </h3>
                            </div>

                            {/* Body text preview */}
                            <div className="space-y-3 mb-8">
                                <p
                                    style={{
                                        fontFamily: `'${config.bodyFont}', sans-serif`,
                                        fontWeight: parseInt(config.bodyWeight),
                                        letterSpacing: config.bodyLetterSpacing,
                                        lineHeight: config.bodyLineHeight,
                                        fontSize: `${sizes.body}px`,
                                    }}
                                    className="text-gray-700"
                                >
                                    Oferujemy najwyższej jakości zabiegi medycyny estetycznej w
                                    Szczecinie. Nasz zespół doświadczonych specjalistów dba o
                                    bezpieczeństwo i komfort każdego pacjenta.
                                </p>
                                <p
                                    style={{
                                        fontFamily: `'${config.bodyFont}', sans-serif`,
                                        fontWeight: parseInt(config.bodyWeight),
                                        letterSpacing: config.bodyLetterSpacing,
                                        lineHeight: config.bodyLineHeight,
                                        fontSize: `${sizes.small}px`,
                                    }}
                                    className="text-gray-500"
                                >
                                    Tekst mniejszy — podpisy, etykiety, informacje dodatkowe.
                                </p>
                            </div>

                            {/* Accent font preview */}
                            <div className="border-t border-gray-100 pt-4">
                                <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">
                                    Czcionka akcentowa
                                </p>
                                <p
                                    style={{
                                        fontFamily: `'${config.accentFont}', serif`,
                                        fontWeight: 400,
                                        fontSize: `${parseFloat(sizes.h4)}px`,
                                        fontStyle: 'italic',
                                    }}
                                    className="text-gray-600"
                                >
                                    Piękno i elegancja
                                </p>
                            </div>

                            {/* Font stack info */}
                            <div className="border-t border-gray-100 pt-4 mt-6">
                                <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">
                                    Stos czcionek
                                </p>
                                <div className="space-y-2 text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Nagłówki:</span>
                                        <span className="font-mono text-gray-700">
                                            {config.headingFont}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Tekst:</span>
                                        <span className="font-mono text-gray-700">
                                            {config.bodyFont}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Akcent:</span>
                                        <span className="font-mono text-gray-700">
                                            {config.accentFont}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
