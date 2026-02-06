import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import ColorPickerField from './ColorPickerField';
import SliderField from './SliderField';
import EditorSection from './EditorSection';
import { Type } from 'lucide-react';

export default function TypographyPanel() {
  const { theme, updateTheme } = useThemeConfig();
  const typo = theme.typography;

  const updateTypo = (partial: Partial<typeof typo>) => {
    updateTheme((p) => ({ ...p, typography: { ...p.typography, ...partial } }));
  };

  return (
    <EditorSection title="Typography & Barriers" icon={<Type className="w-4 h-4" />}>
      <div className="space-y-4 pt-3">
        <ColorPickerField
          label="Heading Color"
          value={typo.headingColor}
          onChange={(c) => updateTypo({ headingColor: c })}
          contrastAgainst={theme.colors.background}
        />
        <ColorPickerField
          label="Body Color"
          value={typo.bodyColor}
          onChange={(c) => updateTypo({ bodyColor: c })}
          contrastAgainst={theme.colors.background}
        />
        <ColorPickerField
          label="Link Color"
          value={typo.linkColor}
          onChange={(c) => updateTypo({ linkColor: c })}
          contrastAgainst={theme.colors.background}
        />
        <ColorPickerField
          label="Link Hover"
          value={typo.linkHoverColor}
          onChange={(c) => updateTypo({ linkHoverColor: c })}
        />

        <div className="border-t border-gray-700/30 pt-4">
          <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-3">
            Text Shadow
          </h4>
          <label className="flex items-center gap-2 text-xs text-gray-400 mb-3">
            <input
              type="checkbox"
              checked={typo.textShadow.enabled}
              onChange={(e) =>
                updateTypo({
                  textShadow: { ...typo.textShadow, enabled: e.target.checked },
                })
              }
              className="rounded border-gray-600 bg-gray-800 text-blue-500"
            />
            Enable Text Shadow
          </label>
          {typo.textShadow.enabled && (
            <div className="space-y-3">
              <ColorPickerField
                label="Shadow Color"
                value={typo.textShadow.color}
                onChange={(c) =>
                  updateTypo({ textShadow: { ...typo.textShadow, color: c } })
                }
              />
              <SliderField
                label="X Offset"
                value={typo.textShadow.x}
                onChange={(v) =>
                  updateTypo({ textShadow: { ...typo.textShadow, x: v } })
                }
                min={-10}
                max={10}
                unit="px"
              />
              <SliderField
                label="Y Offset"
                value={typo.textShadow.y}
                onChange={(v) =>
                  updateTypo({ textShadow: { ...typo.textShadow, y: v } })
                }
                min={-10}
                max={10}
                unit="px"
              />
              <SliderField
                label="Blur"
                value={typo.textShadow.blur}
                onChange={(v) =>
                  updateTypo({ textShadow: { ...typo.textShadow, blur: v } })
                }
                min={0}
                max={20}
                unit="px"
              />
            </div>
          )}
        </div>

        <div className="border-t border-gray-700/30 pt-4">
          <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-3">
            Barrier Effect
          </h4>
          <label className="flex items-center gap-2 text-xs text-gray-400 mb-3">
            <input
              type="checkbox"
              checked={typo.barrierEffect.enabled}
              onChange={(e) =>
                updateTypo({
                  barrierEffect: { ...typo.barrierEffect, enabled: e.target.checked },
                })
              }
              className="rounded border-gray-600 bg-gray-800 text-blue-500"
            />
            Enable Barrier Effect
          </label>
          {typo.barrierEffect.enabled && (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Type
                </label>
                <div className="flex gap-2 mt-1">
                  {(['shadow', 'outline', 'glow'] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() =>
                        updateTypo({
                          barrierEffect: { ...typo.barrierEffect, type },
                        })
                      }
                      className={`px-3 py-1 text-xs rounded-lg capitalize ${
                        typo.barrierEffect.type === type
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-800 text-gray-400'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
              <ColorPickerField
                label="Barrier Color"
                value={typo.barrierEffect.color}
                onChange={(c) =>
                  updateTypo({ barrierEffect: { ...typo.barrierEffect, color: c } })
                }
              />
              <SliderField
                label="Intensity"
                value={typo.barrierEffect.intensity}
                onChange={(v) =>
                  updateTypo({ barrierEffect: { ...typo.barrierEffect, intensity: v } })
                }
                min={0}
                max={1}
                step={0.01}
              />
            </div>
          )}
        </div>
      </div>
    </EditorSection>
  );
}
