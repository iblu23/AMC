import { logger } from '@/lib/client-logger';
import { useState, useEffect, useCallback } from 'react';
import { adminApi } from '../../services/adminApi';
import { areJsonValuesEqual } from '@/lib/objectSerialization';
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
    normalizeFontConfig,
    GOOGLE_FONTS,
    FONT_WEIGHTS,
    LINE_HEIGHT_OPTIONS,
    TEXT_TRANSFORM_OPTIONS,
    LETTER_SPACING_OPTIONS,
    buildGoogleFontsUrl,
    calculateTypeScale,
    isBundledDefaultFontSet,
    resolveConfiguredFontStack,
    FONT_SETTINGS_REFRESH_EVENT,
    FONT_SETTINGS_REFRESH_STORAGE_KEY,
} from '../../config/fonts';
import { isCustomFontAvailable, loadCustomFontByName } from '../../lib/customFonts';

interface SectionProps {
    title: string;
    icon: React.ReactNode;
    defaultOpen?: boolean;
    children: React.ReactNode;
}

function CollapsibleSection({ title, icon, defaultOpen = true, children }: SectionProps) {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] overflow-hidden">
            <button
                onClick={() => setOpen(!open)}
                className="w-full flex items-center justify-between px-6 py-4 hover:bg-[#F7F9FB] transition-colors"
            >
                <div className="flex items-center gap-3">
                    {icon}
                    <h3 className="text-lg font-semibold text-[#1A2332]">{title}</h3>
                </div>
                {open ? (
                    <ChevronUp className="w-5 h-5 text-[#8FA0B4]" />
                ) : (
                    <ChevronDown className="w-5 h-5 text-[#8FA0B4]" />
                )}
            </button>
            {open && <div className="px-6 pb-6 border-t border-[#E8ECF0] pt-4">{children}</div>}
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
            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">{label}</label>
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] bg-white text-[#1A2332]"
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
                <label className="text-sm font-medium text-[#5A6A7E]">{label}</label>
                <span className="text-sm text-[#1D5394] font-mono">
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
                className="w-full h-2 bg-[#E2E6EA] rounded-lg appearance-none cursor-pointer accent-[#1D5394]"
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

    const hasChanges = !areJsonValuesEqual(config, savedConfig);

    const notifyFontSettingsUpdated = () => {
        if (typeof window === 'undefined') {
            return;
        }

        const updatedAt = String(Date.now());
        localStorage.setItem(FONT_SETTINGS_REFRESH_STORAGE_KEY, updatedAt);
        window.dispatchEvent(
            new CustomEvent(FONT_SETTINGS_REFRESH_EVENT, { detail: { updatedAt } })
        );
    };

    const loadFontSettings = useCallback(async () => {
        try {
            setLoading(true);
            const response = await adminApi.getFontSettings();
            if (response.data) {
                const normalized = normalizeFontConfig(response.data);
                setConfig(normalized);
                setSavedConfig(normalized);
            }
        } catch (error) {
            logger.error('Failed to load font settings:', { error: error });
            setStatus({ type: 'error', message: 'Nie udało się załadować ustawień czcionek' });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadFontSettings();
    }, [loadFontSettings]);

    const PRESETS: { key: string; label: string; config: Partial<FontConfig> }[] = [
        {
            key: 'clean-trustworthy',
            label: 'Clean & Trustworthy',
            config: {
                headingFont: 'Poltawski Nowy',
                bodyFont: 'Lato',
                accentFont: 'Cormorant',
            },
        },
        {
            key: 'modern-minimal',
            label: 'Modern & Minimal',
            config: {
                headingFont: 'Raleway',
                bodyFont: 'Work Sans',
                accentFont: 'Prata',
            },
        },
        {
            key: 'elegant-brand',
            label: 'Elegant Brand Feel',
            config: {
                headingFont: 'Cormorant Garamond',
                bodyFont: 'Mulish',
                accentFont: 'Paris Signature',
            },
        },
        {
            key: 'premium-aesthetic',
            label: 'Premium Aesthetic',
            config: {
                headingFont: 'Prata',
                bodyFont: 'Lato',
                accentFont: 'Paris Signature',
            },
        },
    ];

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
        // Attempt to load any uploaded custom fonts for preview
        try {
            if (isCustomFontAvailable(config.headingFont))
                void loadCustomFontByName(config.headingFont);
            if (isCustomFontAvailable(config.bodyFont)) void loadCustomFontByName(config.bodyFont);
            if (isCustomFontAvailable(config.accentFont))
                void loadCustomFontByName(config.accentFont);
        } catch {
            // non-blocking
        }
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
                const normalized = normalizeFontConfig(response.data);
                setSavedConfig(normalized);
                setConfig(normalized);
            }
            notifyFontSettingsUpdated();
            setStatus({ type: 'success', message: 'Ustawienia czcionek zapisane pomyślnie' });
            setTimeout(() => setStatus(null), 3000);
        } catch (error) {
            logger.error('Failed to save font settings:', { error: error });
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
                const normalized = normalizeFontConfig(response.data);
                setConfig(normalized);
                setSavedConfig(normalized);
            }
            notifyFontSettingsUpdated();
            setStatus({
                type: 'success',
                message: 'Ustawienia czcionek przywrócone do domyślnych',
            });
            setTimeout(() => setStatus(null), 3000);
        } catch (error) {
            logger.error('Failed to reset font settings:', { error: error });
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
                <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#E2E6EA] border-t-[#1D5394]"></div>
            </div>
        );
    }

    const sizes = calculateTypeScale(config.baseFontSize, config.scaleRatio);

    return (
        <div>
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-[#1A2332]">Edytor Czcionek</h2>
                    <p className="text-sm text-[#5A6A7E] mt-1">
                        Zarządzaj typografią strony internetowej
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setShowPreview(!showPreview)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
                            showPreview
                                ? 'bg-[#EAF1FB] border-[#DDE2E8] text-[#1D5394]'
                                : 'bg-white border-[#DDE2E8] text-[#5A6A7E] hover:bg-[#F7F9FB]'
                        }`}
                    >
                        <Eye className="w-4 h-4" />
                        Podgląd
                    </button>
                    <button
                        onClick={handleReset}
                        disabled={saving}
                        className="flex items-center gap-2 px-4 py-2 bg-white border border-[#DDE2E8] text-[#5A6A7E] rounded-lg hover:bg-[#F7F9FB] transition-colors disabled:opacity-50"
                    >
                        <RotateCcw className="w-4 h-4" />
                        Resetuj
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={saving || !hasChanges}
                        className="flex items-center gap-2 px-4 py-2 bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
                        icon={<Type className="w-5 h-5 text-[#1D5394]" />}
                    >
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-2">
                                Presety par czcionek
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {PRESETS.map((p) => (
                                    <button
                                        key={p.key}
                                        onClick={() => {
                                            const merged = {
                                                ...config,
                                                ...p.config,
                                            } as FontConfig;
                                            const normalized: FontConfig = {
                                                ...merged,
                                                googleFontsUrl: buildGoogleFontsUrl(
                                                    merged.headingFont,
                                                    merged.bodyFont,
                                                    merged.accentFont
                                                ),
                                            };
                                            setConfig(normalized);
                                        }}
                                        className="px-3 py-1.5 bg-white border border-[#E8ECF0] rounded-lg text-sm text-[#1A2332] hover:bg-[#F7F9FB]"
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>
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
                        icon={<Type className="w-5 h-5 text-[#1D5394]" />}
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
                            <div className="bg-[#F7F9FB] rounded-lg p-4 mt-2">
                                <p className="text-xs font-medium text-[#5A6A7E] uppercase mb-2">
                                    Obliczone rozmiary
                                </p>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                    <span className="text-[#5A6A7E]">H1:</span>
                                    <span className="font-mono text-[#1A2332]">{sizes.h1}px</span>
                                    <span className="text-[#5A6A7E]">H2:</span>
                                    <span className="font-mono text-[#1A2332]">{sizes.h2}px</span>
                                    <span className="text-[#5A6A7E]">H3:</span>
                                    <span className="font-mono text-[#1A2332]">{sizes.h3}px</span>
                                    <span className="text-[#5A6A7E]">H4:</span>
                                    <span className="font-mono text-[#1A2332]">{sizes.h4}px</span>
                                    <span className="text-[#5A6A7E]">Body:</span>
                                    <span className="font-mono text-[#1A2332]">{sizes.body}px</span>
                                    <span className="text-[#5A6A7E]">Small:</span>
                                    <span className="font-mono text-[#1A2332]">
                                        {sizes.small}px
                                    </span>
                                </div>
                            </div>
                        </div>
                    </CollapsibleSection>

                    {/* Letter Spacing */}
                    <CollapsibleSection
                        title="Rozstaw liter"
                        icon={<Type className="w-5 h-5 text-purple-600" />}
                        defaultOpen={false}
                    >
                        <div className="space-y-4">
                            <SelectField
                                label="Rozstaw liter nagłówków"
                                value={config.headingLetterSpacing}
                                options={LETTER_SPACING_OPTIONS}
                                onChange={(v) => updateConfig('headingLetterSpacing', v)}
                            />
                            <SelectField
                                label="Rozstaw liter tekstu"
                                value={config.bodyLetterSpacing}
                                options={LETTER_SPACING_OPTIONS}
                                onChange={(v) => updateConfig('bodyLetterSpacing', v)}
                            />
                            <SelectField
                                label="Rozstaw liter akcentu"
                                value={config.accentLetterSpacing}
                                options={LETTER_SPACING_OPTIONS}
                                onChange={(v) => updateConfig('accentLetterSpacing', v)}
                            />
                        </div>
                    </CollapsibleSection>

                    {/* Text Transform */}
                    <CollapsibleSection
                        title="Transformacja tekstu"
                        icon={<Type className="w-5 h-5 text-teal-600" />}
                        defaultOpen={false}
                    >
                        <div className="space-y-4">
                            <SelectField
                                label="Transformacja nagłówków"
                                value={config.headingTextTransform}
                                options={TEXT_TRANSFORM_OPTIONS}
                                onChange={(v) => updateConfig('headingTextTransform', v)}
                            />
                            <SelectField
                                label="Transformacja tekstu"
                                value={config.bodyTextTransform}
                                options={TEXT_TRANSFORM_OPTIONS}
                                onChange={(v) => updateConfig('bodyTextTransform', v)}
                            />
                            <SelectField
                                label="Transformacja akcentu"
                                value={config.accentTextTransform}
                                options={TEXT_TRANSFORM_OPTIONS}
                                onChange={(v) => updateConfig('accentTextTransform', v)}
                            />
                        </div>
                    </CollapsibleSection>

                    {/* Accent Typography */}
                    <CollapsibleSection
                        title="Typografia akcentowa"
                        icon={<Type className="w-5 h-5 text-pink-600" />}
                        defaultOpen={false}
                    >
                        <div className="space-y-4">
                            <SelectField
                                label="Grubość akcentu"
                                value={config.accentWeight}
                                options={FONT_WEIGHTS}
                                onChange={(v) => updateConfig('accentWeight', v)}
                            />
                            <SelectField
                                label="Interlinia akcentu"
                                value={config.accentLineHeight}
                                options={LINE_HEIGHT_OPTIONS}
                                onChange={(v) => updateConfig('accentLineHeight', v)}
                            />
                        </div>
                    </CollapsibleSection>

                    {/* Paragraph Spacing */}
                    <CollapsibleSection
                        title="Odstęp akapitów"
                        icon={<Type className="w-5 h-5 text-cyan-600" />}
                        defaultOpen={false}
                    >
                        <div className="space-y-4">
                            <RangeField
                                label="Odstęp między akapitami"
                                value={config.paragraphSpacing}
                                min={0}
                                max={3}
                                step={0.1}
                                unit="em"
                                onChange={(v) => updateConfig('paragraphSpacing', v)}
                            />
                        </div>
                    </CollapsibleSection>

                    {/* Google Fonts URL */}
                    <CollapsibleSection
                        title="Google Fonts URL"
                        icon={<Type className="w-5 h-5 text-red-600" />}
                        defaultOpen={false}
                    >
                        <div>
                            <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                                URL (auto-generowany)
                            </label>
                            <textarea
                                value={config.googleFontsUrl}
                                onChange={(e) => updateConfig('googleFontsUrl', e.target.value)}
                                rows={8}
                                className="w-full px-3 py-2 border border-[#DDE2E8] rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-[#1D5394] text-xs font-mono text-[#5A6A7E] bg-[#F7F9FB] resize-y"
                            />
                            <p className="text-xs text-[#8FA0B4] mt-1">
                                URL jest automatycznie aktualizowany przy zmianie czcionek. Możesz
                                go też edytować ręcznie.
                            </p>
                        </div>
                    </CollapsibleSection>
                </div>

                {/* Preview Column */}
                {showPreview && (
                    <div className="lg:sticky lg:top-8 lg:self-start">
                        <div className="bg-white border border-[#E8ECF0] rounded-xl shadow-[0_1px_4px_rgba(45,65,90,0.08)] p-6 border border-[#E8ECF0]">
                            <h3 className="text-sm font-medium text-[#5A6A7E] uppercase tracking-wider mb-6">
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
                                        letterSpacing: `${config.headingLetterSpacing}em`,
                                        textTransform:
                                            config.headingTextTransform as React.CSSProperties['textTransform'],
                                    }}
                                    className="text-[#1A2332]"
                                >
                                    Art Medical Center
                                </h1>
                                <h2
                                    style={{
                                        fontFamily: resolveConfiguredFontStack('heading', config),
                                        fontWeight: parseInt(config.headingWeight),
                                        lineHeight: config.headingLineHeight,
                                        fontSize: `${sizes.h2}px`,
                                        letterSpacing: `${config.headingLetterSpacing}em`,
                                        textTransform:
                                            config.headingTextTransform as React.CSSProperties['textTransform'],
                                    }}
                                    className="text-[#1A2332]"
                                >
                                    Medycyna Estetyczna
                                </h2>
                                <h3
                                    style={{
                                        fontFamily: resolveConfiguredFontStack('heading', config),
                                        fontWeight: parseInt(config.headingWeight),
                                        lineHeight: config.headingLineHeight,
                                        fontSize: `${sizes.h3}px`,
                                        letterSpacing: `${config.headingLetterSpacing}em`,
                                        textTransform:
                                            config.headingTextTransform as React.CSSProperties['textTransform'],
                                    }}
                                    className="text-[#5A6A7E]"
                                >
                                    Nasze Zabiegi
                                </h3>
                            </div>

                            {/* Body text preview */}
                            <div
                                className="mb-8"
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: `${config.paragraphSpacing}em`,
                                }}
                            >
                                <p
                                    style={{
                                        fontFamily: resolveConfiguredFontStack('body', config),
                                        fontWeight: parseInt(config.bodyWeight),
                                        lineHeight: config.bodyLineHeight,
                                        fontSize: `${sizes.body}px`,
                                        letterSpacing: `${config.bodyLetterSpacing}em`,
                                        textTransform:
                                            config.bodyTextTransform as React.CSSProperties['textTransform'],
                                    }}
                                    className="text-[#5A6A7E]"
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
                                        letterSpacing: `${config.bodyLetterSpacing}em`,
                                        textTransform:
                                            config.bodyTextTransform as React.CSSProperties['textTransform'],
                                    }}
                                    className="text-[#5A6A7E]"
                                >
                                    Tekst mniejszy — podpisy, etykiety, informacje dodatkowe.
                                </p>
                            </div>

                            {/* Accent font preview */}
                            <div className="border-t border-[#E8ECF0] pt-4">
                                <p className="text-xs text-[#8FA0B4] uppercase tracking-wider mb-2">
                                    Czcionka akcentowa
                                </p>
                                <p
                                    style={{
                                        fontFamily: resolveConfiguredFontStack('accent', config),
                                        fontWeight: parseInt(config.accentWeight),
                                        lineHeight: config.accentLineHeight,
                                        fontSize: `${parseFloat(sizes.h4)}px`,
                                        fontStyle: 'italic',
                                        letterSpacing: `${config.accentLetterSpacing}em`,
                                        textTransform:
                                            config.accentTextTransform as React.CSSProperties['textTransform'],
                                    }}
                                    className="text-[#5A6A7E]"
                                >
                                    Piękno i elegancja
                                </p>
                            </div>

                            {/* Font stack info */}
                            <div className="border-t border-[#E8ECF0] pt-4 mt-6">
                                <p className="text-xs text-[#8FA0B4] uppercase tracking-wider mb-3">
                                    Stos czcionek
                                </p>
                                <div className="space-y-2 text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-[#5A6A7E]">Nagłówki:</span>
                                        <span className="font-mono text-[#5A6A7E]">
                                            {config.headingFont}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-[#5A6A7E]">Tekst:</span>
                                        <span className="font-mono text-[#5A6A7E]">
                                            {config.bodyFont}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-[#5A6A7E]">Akcent:</span>
                                        <span className="font-mono text-[#5A6A7E]">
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
