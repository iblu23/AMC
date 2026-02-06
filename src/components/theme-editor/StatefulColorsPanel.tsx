import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import ColorPickerField from './ColorPickerField';
import SliderField from './SliderField';
import EditorSection from './EditorSection';
import { MousePointer } from 'lucide-react';

export default function StatefulColorsPanel() {
  const { theme, updateTheme } = useThemeConfig();
  const st = theme.stateful;

  return (
    <EditorSection title="Stateful Colors" icon={<MousePointer className="w-4 h-4" />}>
      <div className="space-y-4 pt-3">
        <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">:hover</h4>
        <SliderField
          label="Brightness"
          value={st.hover.brightness}
          onChange={(v) =>
            updateTheme((p) => ({
              ...p,
              stateful: { ...p.stateful, hover: { ...p.stateful.hover, brightness: v } },
            }))
          }
          min={0.5}
          max={1.5}
          step={0.01}
        />
        <SliderField
          label="Scale"
          value={st.hover.scale}
          onChange={(v) =>
            updateTheme((p) => ({
              ...p,
              stateful: { ...p.stateful, hover: { ...p.stateful.hover, scale: v } },
            }))
          }
          min={0.9}
          max={1.15}
          step={0.01}
        />

        <div className="border-t border-gray-700/30 pt-4">
          <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">:active</h4>
        </div>
        <SliderField
          label="Brightness"
          value={st.active.brightness}
          onChange={(v) =>
            updateTheme((p) => ({
              ...p,
              stateful: { ...p.stateful, active: { ...p.stateful.active, brightness: v } },
            }))
          }
          min={0.5}
          max={1.5}
          step={0.01}
        />
        <SliderField
          label="Scale"
          value={st.active.scale}
          onChange={(v) =>
            updateTheme((p) => ({
              ...p,
              stateful: { ...p.stateful, active: { ...p.stateful.active, scale: v } },
            }))
          }
          min={0.9}
          max={1.15}
          step={0.01}
        />

        <div className="border-t border-gray-700/30 pt-4">
          <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">:focus</h4>
        </div>
        <ColorPickerField
          label="Ring Color"
          value={st.focus.ringColor}
          onChange={(c) =>
            updateTheme((p) => ({
              ...p,
              stateful: { ...p.stateful, focus: { ...p.stateful.focus, ringColor: c } },
            }))
          }
        />
        <SliderField
          label="Ring Width"
          value={st.focus.ringWidth}
          onChange={(v) =>
            updateTheme((p) => ({
              ...p,
              stateful: { ...p.stateful, focus: { ...p.stateful.focus, ringWidth: v } },
            }))
          }
          min={1}
          max={6}
          unit="px"
        />
        <SliderField
          label="Ring Offset"
          value={st.focus.ringOffset}
          onChange={(v) =>
            updateTheme((p) => ({
              ...p,
              stateful: { ...p.stateful, focus: { ...p.stateful.focus, ringOffset: v } },
            }))
          }
          min={0}
          max={8}
          unit="px"
        />
      </div>
    </EditorSection>
  );
}
