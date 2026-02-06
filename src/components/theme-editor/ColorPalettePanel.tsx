import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import ColorPickerField from './ColorPickerField';
import EditorSection from './EditorSection';
import { Palette, Sparkles, AlertCircle } from 'lucide-react';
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
          <ColorPickerField
            label="Primary"
            value={theme.colors.primary}
            onChange={(c) => updateColor('primary', c)}
            contrastAgainst={theme.colors.primaryForeground}
          />
          <ColorPickerField
            label="Primary Text"
            value={theme.colors.primaryForeground}
            onChange={(c) => updateColor('primaryForeground', c)}
            contrastAgainst={theme.colors.primary}
          />
          <ColorPickerField
            label="Secondary"
            value={theme.colors.secondary}
            onChange={(c) => updateColor('secondary', c)}
            contrastAgainst={theme.colors.secondaryForeground}
          />
          <ColorPickerField
            label="Secondary Text"
            value={theme.colors.secondaryForeground}
            onChange={(c) => updateColor('secondaryForeground', c)}
            contrastAgainst={theme.colors.secondary}
          />
          <ColorPickerField
            label="Accent"
            value={theme.colors.accent}
            onChange={(c) => updateColor('accent', c)}
            contrastAgainst={theme.colors.accentForeground}
          />
          <ColorPickerField
            label="Accent Text"
            value={theme.colors.accentForeground}
            onChange={(c) => updateColor('accentForeground', c)}
            contrastAgainst={theme.colors.accent}
          />
        </div>
      </EditorSection>

      <EditorSection title="Surface Colors" icon={<Sparkles className="w-4 h-4" />}>
        <div className="grid grid-cols-2 gap-4 pt-3">
          <ColorPickerField
            label="Background"
            value={theme.colors.background}
            onChange={(c) => updateColor('background', c)}
            showAlpha
          />
          <ColorPickerField
            label="Foreground"
            value={theme.colors.foreground}
            onChange={(c) => updateColor('foreground', c)}
            contrastAgainst={theme.colors.background}
          />
          <ColorPickerField
            label="Card"
            value={theme.colors.card}
            onChange={(c) => updateColor('card', c)}
            showAlpha
          />
          <ColorPickerField
            label="Card Text"
            value={theme.colors.cardForeground}
            onChange={(c) => updateColor('cardForeground', c)}
            contrastAgainst={theme.colors.card}
          />
          <ColorPickerField
            label="Muted"
            value={theme.colors.muted}
            onChange={(c) => updateColor('muted', c)}
          />
          <ColorPickerField
            label="Muted Text"
            value={theme.colors.mutedForeground}
            onChange={(c) => updateColor('mutedForeground', c)}
            contrastAgainst={theme.colors.muted}
          />
          <ColorPickerField
            label="Border"
            value={theme.colors.border}
            onChange={(c) => updateColor('border', c)}
          />
          <ColorPickerField
            label="Warm"
            value={theme.colors.warm}
            onChange={(c) => updateColor('warm', c)}
          />
        </div>
      </EditorSection>

      <EditorSection title="Semantic Colors" icon={<AlertCircle className="w-4 h-4" />}>
        <div className="grid grid-cols-2 gap-4 pt-3">
          <ColorPickerField
            label="Success"
            value={theme.semantic.success}
            onChange={(c) => updateSemantic('success', c)}
            contrastAgainst={theme.semantic.successForeground}
          />
          <ColorPickerField
            label="Success Text"
            value={theme.semantic.successForeground}
            onChange={(c) => updateSemantic('successForeground', c)}
            contrastAgainst={theme.semantic.success}
          />
          <ColorPickerField
            label="Warning"
            value={theme.semantic.warning}
            onChange={(c) => updateSemantic('warning', c)}
            contrastAgainst={theme.semantic.warningForeground}
          />
          <ColorPickerField
            label="Warning Text"
            value={theme.semantic.warningForeground}
            onChange={(c) => updateSemantic('warningForeground', c)}
            contrastAgainst={theme.semantic.warning}
          />
          <ColorPickerField
            label="Error"
            value={theme.semantic.error}
            onChange={(c) => updateSemantic('error', c)}
            contrastAgainst={theme.semantic.errorForeground}
          />
          <ColorPickerField
            label="Error Text"
            value={theme.semantic.errorForeground}
            onChange={(c) => updateSemantic('errorForeground', c)}
            contrastAgainst={theme.semantic.error}
          />
          <ColorPickerField
            label="Info"
            value={theme.semantic.info}
            onChange={(c) => updateSemantic('info', c)}
            contrastAgainst={theme.semantic.infoForeground}
          />
          <ColorPickerField
            label="Info Text"
            value={theme.semantic.infoForeground}
            onChange={(c) => updateSemantic('infoForeground', c)}
            contrastAgainst={theme.semantic.info}
          />
        </div>
      </EditorSection>
    </>
  );
}
