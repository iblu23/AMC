import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import OKLCHColorPicker from './precision/OKLCHColorPicker';
import EditorSection from './EditorSection';
import { Palette, Sparkles, AlertCircle } from 'lucide-react';
import { hslToOKLCH, oklchToHSL } from '@/utils/designTokenSync';
import type { HSLColor, ColorPalette, SemanticColors } from '@/types/theme';

export default function ColorPalettePanel() {
  const { theme, updateTheme } = useThemeConfig();

  const updateColor = (key: keyof ColorPalette, color: HSLColor) => {
    updateTheme((prev) => ({
      ...prev,
      colors: { ...prev.colors, [key]: color },
    }));
  };

  const updateSemantic = (key: keyof SemanticColors, color: HSLColor) => {
    updateTheme((prev) => ({
      ...prev,
      semantic: { ...prev.semantic, [key]: color },
    }));
  };

  return (
    <>
      <EditorSection title="Core Palette" icon={<Palette className="w-4 h-4" />} defaultOpen>
        <div className="grid grid-cols-2 gap-4 pt-3">
          <OKLCHColorPicker
            label="Primary"
            value={hslToOKLCH(theme.colors.primary)}
            onChange={(c) => updateColor('primary', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.colors.primaryForeground)}
          />
          <OKLCHColorPicker
            label="Primary Text"
            value={hslToOKLCH(theme.colors.primaryForeground)}
            onChange={(c) => updateColor('primaryForeground', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.colors.primary)}
          />
          <OKLCHColorPicker
            label="Secondary"
            value={hslToOKLCH(theme.colors.secondary)}
            onChange={(c) => updateColor('secondary', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.colors.secondaryForeground)}
          />
          <OKLCHColorPicker
            label="Secondary Text"
            value={hslToOKLCH(theme.colors.secondaryForeground)}
            onChange={(c) => updateColor('secondaryForeground', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.colors.secondary)}
          />
          <OKLCHColorPicker
            label="Accent"
            value={hslToOKLCH(theme.colors.accent)}
            onChange={(c) => updateColor('accent', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.colors.accentForeground)}
          />
          <OKLCHColorPicker
            label="Accent Text"
            value={hslToOKLCH(theme.colors.accentForeground)}
            onChange={(c) => updateColor('accentForeground', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.colors.accent)}
          />
        </div>
      </EditorSection>

      <EditorSection title="Surface Colors" icon={<Sparkles className="w-4 h-4" />}>
        <div className="grid grid-cols-2 gap-4 pt-3">
          <OKLCHColorPicker
            label="Background"
            value={hslToOKLCH(theme.colors.background)}
            onChange={(c) => updateColor('background', oklchToHSL(c))}
            showAlpha
          />
          <OKLCHColorPicker
            label="Foreground"
            value={hslToOKLCH(theme.colors.foreground)}
            onChange={(c) => updateColor('foreground', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.colors.background)}
          />
          <OKLCHColorPicker
            label="Card"
            value={hslToOKLCH(theme.colors.card)}
            onChange={(c) => updateColor('card', oklchToHSL(c))}
            showAlpha
          />
          <OKLCHColorPicker
            label="Card Text"
            value={hslToOKLCH(theme.colors.cardForeground)}
            onChange={(c) => updateColor('cardForeground', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.colors.card)}
          />
          <OKLCHColorPicker
            label="Muted"
            value={hslToOKLCH(theme.colors.muted)}
            onChange={(c) => updateColor('muted', oklchToHSL(c))}
          />
          <OKLCHColorPicker
            label="Muted Text"
            value={hslToOKLCH(theme.colors.mutedForeground)}
            onChange={(c) => updateColor('mutedForeground', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.colors.muted)}
          />
          <OKLCHColorPicker
            label="Border"
            value={hslToOKLCH(theme.colors.border)}
            onChange={(c) => updateColor('border', oklchToHSL(c))}
          />
          <OKLCHColorPicker
            label="Warm"
            value={hslToOKLCH(theme.colors.warm)}
            onChange={(c) => updateColor('warm', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.colors.warmForeground)}
          />
          <OKLCHColorPicker
            label="Warm Text"
            value={hslToOKLCH(theme.colors.warmForeground)}
            onChange={(c) => updateColor('warmForeground', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.colors.warm)}
          />
        </div>
      </EditorSection>

      <EditorSection title="Semantic Colors" icon={<AlertCircle className="w-4 h-4" />}>
        <div className="grid grid-cols-2 gap-4 pt-3">
          <OKLCHColorPicker
            label="Success"
            value={hslToOKLCH(theme.semantic.success)}
            onChange={(c) => updateSemantic('success', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.semantic.successForeground)}
          />
          <OKLCHColorPicker
            label="Success Text"
            value={hslToOKLCH(theme.semantic.successForeground)}
            onChange={(c) => updateSemantic('successForeground', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.semantic.success)}
          />
          <OKLCHColorPicker
            label="Warning"
            value={hslToOKLCH(theme.semantic.warning)}
            onChange={(c) => updateSemantic('warning', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.semantic.warningForeground)}
          />
          <OKLCHColorPicker
            label="Warning Text"
            value={hslToOKLCH(theme.semantic.warningForeground)}
            onChange={(c) => updateSemantic('warningForeground', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.semantic.warning)}
          />
          <OKLCHColorPicker
            label="Error"
            value={hslToOKLCH(theme.semantic.error)}
            onChange={(c) => updateSemantic('error', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.semantic.errorForeground)}
          />
          <OKLCHColorPicker
            label="Error Text"
            value={hslToOKLCH(theme.semantic.errorForeground)}
            onChange={(c) => updateSemantic('errorForeground', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.semantic.error)}
          />
          <OKLCHColorPicker
            label="Info"
            value={hslToOKLCH(theme.semantic.info)}
            onChange={(c) => updateSemantic('info', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.semantic.infoForeground)}
          />
          <OKLCHColorPicker
            label="Info Text"
            value={hslToOKLCH(theme.semantic.infoForeground)}
            onChange={(c) => updateSemantic('infoForeground', oklchToHSL(c))}
            contrastAgainst={hslToOKLCH(theme.semantic.info)}
          />
        </div>
      </EditorSection>
    </>
  );
}
