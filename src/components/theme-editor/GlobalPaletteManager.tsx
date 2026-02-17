import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import ColorPickerField from './ColorPickerField';
import EditorSection from './EditorSection';
import { VisualStylesEngine } from '@/utils/visualStylesEngine';
import type { HSLColor } from '@/types/theme';
import { Info, Sparkles, RefreshCw, Copy, Check } from 'lucide-react';
import { useState } from 'react';

export default function GlobalPaletteManager() {
    const { theme, updateTheme } = useThemeConfig();
    const [copiedColor, setCopiedColor] = useState<string | null>(null);

    const updateExtendedColor = (
        key: keyof NonNullable<typeof theme.extendedPalette>,
        color: HSLColor
    ) => {
        updateTheme((prev) => ({
            ...prev,
            extendedPalette: {
                medicalTaupe: { h: 30, s: 22, l: 63 },
                medicalParchment: { h: 30, s: 15, l: 95 },
                deepEbonyTaupe: { h: 30, s: 25, l: 15 },
                royalPlum: { h: 285, s: 35, l: 45 },
                clinicalCalm: { h: 200, s: 18, l: 92 },
                warmBeige: { h: 30, s: 18, l: 75 },
                glassWhite: { h: 0, s: 0, l: 100, a: 0.5 },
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
                ...prev.extendedPalette,
                [key]: color,
            },
        }));
    };

    const generateMedicalPalette = () => {
        const palette = VisualStylesEngine.generateMedicalAestheticsPalette();
        updateTheme((prev) => ({
            ...prev,
            extendedPalette: {
                medicalTaupe: palette.primary,
                medicalParchment: palette.backgroundParchment,
                deepEbonyTaupe: palette.foregroundTaupe,
                royalPlum: { h: 285, s: 35, l: 45 },
                clinicalCalm: { h: 200, s: 18, l: 92 },
                warmBeige: { h: 30, s: 18, l: 75 },
                glassWhite: palette.glassBase,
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
            },
            colors: {
                ...prev.colors,
                primary: palette.primary,
                background: palette.backgroundParchment,
                foreground: palette.foregroundTaupe,
                muted: palette.muted,
            },
        }));
    };

    const generateHarmoniousPalette = () => {
        const baseColor = theme.colors.primary;
        const harmonious = VisualStylesEngine.generateHarmoniousPalette(baseColor);

        updateTheme((prev) => ({
            ...prev,
            colors: {
                ...prev.colors,
                secondary: harmonious.analogous[0],
                accent: harmonious.complementary,
                warm: harmonious.lighter,
            },
        }));
    };

    const checkContrast = (fg: HSLColor, bg: HSLColor) => {
        return VisualStylesEngine.calculateContrast(fg, bg);
    };

    const copyColorValue = (color: HSLColor, label: string) => {
        const colorStr = `hsl(${color.h}, ${color.s}%, ${color.l}%)`;
        navigator.clipboard.writeText(colorStr);
        setCopiedColor(label);
        setTimeout(() => setCopiedColor(null), 2000);
    };

    const extendedPalette = theme.extendedPalette || {
        medicalTaupe: { h: 30, s: 22, l: 63 },
        medicalParchment: { h: 30, s: 15, l: 95 },
        deepEbonyTaupe: { h: 30, s: 25, l: 15 },
        royalPlum: { h: 285, s: 35, l: 45 },
        clinicalCalm: { h: 200, s: 18, l: 92 },
        warmBeige: { h: 30, s: 18, l: 75 },
        glassWhite: { h: 0, s: 0, l: 100, a: 0.5 },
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

    const bgContrast = checkContrast(theme.colors.foreground, theme.colors.background);
    const primaryContrast = checkContrast(theme.colors.primaryForeground, theme.colors.primary);

    return (
        <div className="space-y-3">
            <EditorSection
                title="Medical Aesthetics Palette"
                icon={<Sparkles className="w-3.5 h-3.5" />}
            >
                <div className="space-y-3">
                    <div className="flex gap-2">
                        <button
                            onClick={generateMedicalPalette}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-gradient-to-r from-amber-600/20 to-rose-600/20 border border-amber-500/30 text-amber-300 hover:border-amber-400/50 transition-all"
                        >
                            <Sparkles className="w-3.5 h-3.5" />
                            Generate Medical Luxury
                        </button>
                        <button
                            onClick={generateHarmoniousPalette}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:border-purple-400/50 transition-all"
                        >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Harmonize
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <ColorPickerField
                            label="Medical Taupe"
                            value={extendedPalette.medicalTaupe}
                            onChange={(c) => updateExtendedColor('medicalTaupe', c)}
                        />
                        <ColorPickerField
                            label="Medical Parchment"
                            value={extendedPalette.medicalParchment}
                            onChange={(c) => updateExtendedColor('medicalParchment', c)}
                        />
                        <ColorPickerField
                            label="Deep Ebony-Taupe"
                            value={extendedPalette.deepEbonyTaupe}
                            onChange={(c) => updateExtendedColor('deepEbonyTaupe', c)}
                        />
                        <ColorPickerField
                            label="Royal Plum"
                            value={extendedPalette.royalPlum}
                            onChange={(c) => updateExtendedColor('royalPlum', c)}
                        />
                        <ColorPickerField
                            label="Clinical Calm"
                            value={extendedPalette.clinicalCalm}
                            onChange={(c) => updateExtendedColor('clinicalCalm', c)}
                        />
                        <ColorPickerField
                            label="Warm Beige"
                            value={extendedPalette.warmBeige}
                            onChange={(c) => updateExtendedColor('warmBeige', c)}
                        />
                    </div>

                    <div className="bg-gray-900/50 rounded-lg p-3 border border-gray-700/50">
                        <div className="flex items-start gap-2 mb-2">
                            <Info className="w-3.5 h-3.5 text-blue-400 mt-0.5 shrink-0" />
                            <p className="text-[10px] text-gray-400 leading-relaxed">
                                Medical Aesthetics Palette uses refined HSL coordinates for
                                warmth-focused design. Avoid pure black (#000000) for elegant
                                legibility.
                            </p>
                        </div>
                        <div className="space-y-1.5 text-[10px]">
                            <div className="flex justify-between items-center">
                                <span className="text-gray-500">Primary: hsl(30, 22%, 63%)</span>
                                <button
                                    onClick={() =>
                                        copyColorValue(extendedPalette.medicalTaupe, 'taupe')
                                    }
                                    className="p-1 hover:bg-gray-800 rounded transition-colors"
                                    title="Copy color value"
                                >
                                    {copiedColor === 'taupe' ? (
                                        <Check className="w-3 h-3 text-emerald-400" />
                                    ) : (
                                        <Copy className="w-3 h-3 text-gray-500" />
                                    )}
                                </button>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-500">Background: hsl(30, 15%, 95%)</span>
                                <button
                                    onClick={() =>
                                        copyColorValue(
                                            extendedPalette.medicalParchment,
                                            'parchment'
                                        )
                                    }
                                    className="p-1 hover:bg-gray-800 rounded transition-colors"
                                    title="Copy color value"
                                >
                                    {copiedColor === 'parchment' ? (
                                        <Check className="w-3 h-3 text-emerald-400" />
                                    ) : (
                                        <Copy className="w-3 h-3 text-gray-500" />
                                    )}
                                </button>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-500">Text: hsl(30, 25%, 15%)</span>
                                <button
                                    onClick={() =>
                                        copyColorValue(extendedPalette.deepEbonyTaupe, 'ebony')
                                    }
                                    className="p-1 hover:bg-gray-800 rounded transition-colors"
                                    title="Copy color value"
                                >
                                    {copiedColor === 'ebony' ? (
                                        <Check className="w-3 h-3 text-emerald-400" />
                                    ) : (
                                        <Copy className="w-3 h-3 text-gray-500" />
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </EditorSection>

            <EditorSection title="Accessibility & Contrast" icon={<Info className="w-3.5 h-3.5" />}>
                <div className="space-y-2">
                    <div className="bg-gray-900/50 rounded-lg p-3 border border-gray-700/50">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs text-gray-400">Background / Foreground</span>
                            <span
                                className={`text-xs font-bold ${bgContrast.aa ? 'text-emerald-400' : 'text-red-400'}`}
                            >
                                {bgContrast.ratio.toFixed(2)}:1
                            </span>
                        </div>
                        <div className="flex gap-1 text-[10px]">
                            <span
                                className={`px-2 py-0.5 rounded ${bgContrast.aa ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}
                            >
                                {bgContrast.level}
                            </span>
                            {bgContrast.aaa && (
                                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                                    AAA ✓
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="bg-gray-900/50 rounded-lg p-3 border border-gray-700/50">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs text-gray-400">
                                Primary / Primary Foreground
                            </span>
                            <span
                                className={`text-xs font-bold ${primaryContrast.aa ? 'text-emerald-400' : 'text-red-400'}`}
                            >
                                {primaryContrast.ratio.toFixed(2)}:1
                            </span>
                        </div>
                        <div className="flex gap-1 text-[10px]">
                            <span
                                className={`px-2 py-0.5 rounded ${primaryContrast.aa ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}
                            >
                                {primaryContrast.level}
                            </span>
                            {primaryContrast.aaa && (
                                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                                    AAA ✓
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="bg-blue-900/20 rounded-lg p-2.5 border border-blue-500/20">
                        <p className="text-[10px] text-blue-300 leading-relaxed">
                            <strong className="font-semibold">WCAG 2.1 Compliance:</strong> AA
                            requires 4.5:1 for normal text, 3:1 for large text. AAA requires 7:1 for
                            normal text.
                        </p>
                    </div>
                </div>
            </EditorSection>

            <EditorSection title="Color Harmonies" icon={<Sparkles className="w-3.5 h-3.5" />}>
                <div className="space-y-2">
                    <div className="text-[10px] text-gray-400 mb-2">
                        Generate harmonious color schemes based on your primary color
                    </div>

                    {(() => {
                        const harmonious = VisualStylesEngine.generateHarmoniousPalette(
                            theme.colors.primary
                        );
                        return (
                            <div className="space-y-2">
                                <div className="flex gap-2">
                                    <div
                                        className="flex-1 h-12 rounded-lg border border-gray-700/50"
                                        style={{
                                            background: `hsl(${harmonious.analogous[0].h}, ${harmonious.analogous[0].s}%, ${harmonious.analogous[0].l}%)`,
                                        }}
                                        title="Analogous 1"
                                    />
                                    <div
                                        className="flex-1 h-12 rounded-lg border border-gray-700/50"
                                        style={{
                                            background: `hsl(${harmonious.analogous[1].h}, ${harmonious.analogous[1].s}%, ${harmonious.analogous[1].l}%)`,
                                        }}
                                        title="Analogous 2"
                                    />
                                </div>
                                <div className="flex gap-2">
                                    <div
                                        className="flex-1 h-12 rounded-lg border border-gray-700/50"
                                        style={{
                                            background: `hsl(${harmonious.complementary.h}, ${harmonious.complementary.s}%, ${harmonious.complementary.l}%)`,
                                        }}
                                        title="Complementary"
                                    />
                                    <div
                                        className="flex-1 h-12 rounded-lg border border-gray-700/50"
                                        style={{
                                            background: `hsl(${harmonious.triadic[0].h}, ${harmonious.triadic[0].s}%, ${harmonious.triadic[0].l}%)`,
                                        }}
                                        title="Triadic 1"
                                    />
                                    <div
                                        className="flex-1 h-12 rounded-lg border border-gray-700/50"
                                        style={{
                                            background: `hsl(${harmonious.triadic[1].h}, ${harmonious.triadic[1].s}%, ${harmonious.triadic[1].l}%)`,
                                        }}
                                        title="Triadic 2"
                                    />
                                </div>
                            </div>
                        );
                    })()}
                </div>
            </EditorSection>
        </div>
    );
}
