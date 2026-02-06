import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import ColorPickerField from './ColorPickerField';
import SliderField from './SliderField';
import EditorSection from './EditorSection';
import { Box } from 'lucide-react';
import type { HSLColor, PremiumBackgroundConfig } from '@/types/theme';

export default function PremiumBackgroundPanel() {
  const { theme, updateTheme } = useThemeConfig();
  const pb = theme.premiumBackground;

  const updatePb = (partial: Partial<PremiumBackgroundConfig>) => {
    updateTheme((p) => ({
      ...p,
      premiumBackground: { ...p.premiumBackground, ...partial },
    }));
  };

  const updateFallback = (key: 'from' | 'via' | 'to', color: HSLColor) => {
    updateTheme((p) => ({
      ...p,
      premiumBackground: {
        ...p.premiumBackground,
        fallbackGradient: {
          ...p.premiumBackground.fallbackGradient,
          [key]: color,
        },
      },
    }));
  };

  return (
    <EditorSection title="3D Premium Background" icon={<Box className="w-4 h-4" />}>
      <div className="space-y-4 pt-3">
        <p className="text-[10px] text-gray-500 leading-relaxed">
          Controls the 3D flowing wave background colors. These map to the WebGL shader uniforms
          and CSS fallback gradient.
        </p>

        <div className="space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Wave Colors
          </div>
          <ColorPickerField
            label="Light (Base)"
            value={pb.colorLight}
            onChange={(c) => updatePb({ colorLight: c })}
          />
          <ColorPickerField
            label="Mid (Tone)"
            value={pb.colorMid}
            onChange={(c) => updatePb({ colorMid: c })}
          />
          <ColorPickerField
            label="Dark (Accent)"
            value={pb.colorDark}
            onChange={(c) => updatePb({ colorDark: c })}
          />
          <ColorPickerField
            label="Warm (Secondary)"
            value={pb.colorWarm}
            onChange={(c) => updatePb({ colorWarm: c })}
          />
        </div>

        <SliderField
          label="Wave Opacity"
          value={pb.opacity}
          onChange={(v) => updatePb({ opacity: v })}
          min={0.1}
          max={1}
          step={0.05}
        />

        <div className="space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Fallback Gradient
          </div>
          <p className="text-[10px] text-gray-500 leading-relaxed">
            Used when WebGL is unavailable or as the base layer behind the 3D waves.
          </p>
          <ColorPickerField
            label="From"
            value={pb.fallbackGradient.from}
            onChange={(c) => updateFallback('from', c)}
          />
          <ColorPickerField
            label="Via"
            value={pb.fallbackGradient.via}
            onChange={(c) => updateFallback('via', c)}
          />
          <ColorPickerField
            label="To"
            value={pb.fallbackGradient.to}
            onChange={(c) => updateFallback('to', c)}
          />
        </div>
      </div>
    </EditorSection>
  );
}
