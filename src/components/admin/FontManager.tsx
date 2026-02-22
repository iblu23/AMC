import { useState, useEffect, useCallback } from 'react';
import { adminApi } from '../../services/adminApi';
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
import {
    FontConfig,
    DEFAULT_FONT_CONFIG,
    GOOGLE_FONTS,
    FONT_WEIGHTS,
    LINE_HEIGHT_OPTIONS,
    buildGoogleFontsUrl,
    calculateTypeScale,
    isBundledDefaultFontSet,
    resolveConfiguredFontStack,
} from '../../config/fonts';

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
    const [config, setConfig] = useState<FontConfig>(DEFAULT_FONT_CONFIG);
    const [savedConfig, setSavedConfig] = useState<FontConfig>(DEFAULT_FONT_CONFIG);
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
        const useBundledFonts = isBundledDefaultFontSet(config);
        const url = buildGoogleFontsUrl(config.headingFont, config.bodyFont, config.accentFont);

        let link = document.getElementById('font-manager-preview-fonts') as HTMLLinkElement | null;

        if (useBundledFonts) {
            if (link) {
                link.disabled = true;
                link.href = '';
            }
            return;
        }

        if (!link) {
            link = document.createElement('link');
            link.id = 'font-manager-preview-fonts';
            link.rel = 'stylesheet';
            document.head.appendChild(link);
        }

        if (link.disabled) {
            link.disabled = false;
        }
        link.href = url;
    }, [config.headingFont, config.bodyFont, config.accentFont]);

    const updateConfig = (key: keyof FontConfig, value: string) => {
        setConfig((prev) => {
            const updated = { ...prev, [key]: value };
            // Auto-update Google Fonts URL when fonts change
            if (key === 'headingFont' || key === 'bodyFont' || key === 'accentFont') {
                updated.googleFontsUrl = buildGoogleFontsUrl(
                    key === 'headingFont' ? value : prev.headingFont,
                    key === 'bodyFont' ? value : prev.bodyFont,
                    key === 'accentFont' ? value : prev.accentFont
                );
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

    const sizes = calculateTypeScale(config.baseFontSize, config.scaleRatio);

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
                                    <span className="text-gray-600">Body:</span>
                                    <span className="font-mono text-gray-900">{sizes.body}px</span>
                                    <span className="text-gray-600">Small:</span>
                                    <span className="font-mono text-gray-900">{sizes.small}px</span>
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
                                        fontFamily: resolveConfiguredFontStack('heading', config),
                                        fontWeight: parseInt(config.headingWeight),
                                        lineHeight: config.headingLineHeight,
                                        fontSize: `${sizes.h1}px`,
                                    }}
                                    className="text-gray-900"
                                >
                                    Art Medical Center
                                </h1>
                                <h2
                                    style={{
                                        fontFamily: resolveConfiguredFontStack('heading', config),
                                        fontWeight: parseInt(config.headingWeight),
                                        lineHeight: config.headingLineHeight,
                                        fontSize: `${sizes.h2}px`,
                                    }}
                                    className="text-gray-800"
                                >
                                    Medycyna Estetyczna
                                </h2>
                                <h3
                                    style={{
                                        fontFamily: resolveConfiguredFontStack('heading', config),
                                        fontWeight: parseInt(config.headingWeight),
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
                                        fontFamily: resolveConfiguredFontStack('body', config),
                                        fontWeight: parseInt(config.bodyWeight),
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
                                        fontFamily: resolveConfiguredFontStack('body', config),
                                        fontWeight: parseInt(config.bodyWeight),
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
                                        fontFamily: resolveConfiguredFontStack('accent', config),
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
