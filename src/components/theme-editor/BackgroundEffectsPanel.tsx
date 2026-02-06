import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import ColorPickerField from './ColorPickerField';
import SliderField from './SliderField';
import EditorSection from './EditorSection';
import { Paintbrush, Plus, Trash2 } from 'lucide-react';
import type { BackgroundEffects, HSLColor } from '@/types/theme';

const BG_TYPES: Array<{ value: BackgroundEffects['type']; label: string }> = [
  { value: 'solid', label: 'Solid' },
  { value: 'linear-gradient', label: 'Linear Gradient' },
  { value: 'radial-gradient', label: 'Radial Gradient' },
  { value: 'mesh-gradient', label: 'Mesh Gradient' },
  { value: 'noise', label: 'Animated Noise' },
  { value: 'svg-pattern', label: 'SVG Pattern' },
];

const SVG_PATTERNS = ['dots', 'grid', 'diagonal', 'hexagons', 'waves', 'crosses'] as const;

export default function BackgroundEffectsPanel() {
  const { theme, updateTheme } = useThemeConfig();
  const fx = theme.backgroundEffects;

  const updateFx = (partial: Partial<BackgroundEffects>) => {
    updateTheme((p) => ({
      ...p,
      backgroundEffects: { ...p.backgroundEffects, ...partial },
    }));
  };

  const updateLinearStop = (idx: number, color: HSLColor) => {
    if (!fx.linearGradient) return;
    const stops = [...fx.linearGradient.stops];
    stops[idx] = { ...stops[idx], color };
    updateFx({ linearGradient: { ...fx.linearGradient, stops } });
  };

  const addLinearStop = () => {
    if (!fx.linearGradient) return;
    const stops = [
      ...fx.linearGradient.stops,
      { color: { h: 0, s: 0, l: 50 }, position: 100 },
    ];
    updateFx({ linearGradient: { ...fx.linearGradient, stops } });
  };

  const removeLinearStop = (idx: number) => {
    if (!fx.linearGradient || fx.linearGradient.stops.length <= 2) return;
    const stops = fx.linearGradient.stops.filter((_, i) => i !== idx);
    updateFx({ linearGradient: { ...fx.linearGradient, stops } });
  };

  return (
    <EditorSection title="Background Effects" icon={<Paintbrush className="w-4 h-4" />}>
      <div className="space-y-4 pt-3">
        <div>
          <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Effect Type
          </label>
          <div className="grid grid-cols-2 gap-1.5 mt-2">
            {BG_TYPES.map((t) => (
              <button
                key={t.value}
                onClick={() => {
                  const base: Partial<BackgroundEffects> = { type: t.value };
                  if (t.value === 'solid' && !fx.solidColor) {
                    base.solidColor = { h: 30, s: 15, l: 95 };
                  }
                  if (t.value === 'linear-gradient' && !fx.linearGradient) {
                    base.linearGradient = {
                      angle: 135,
                      stops: [
                        { color: { h: 30, s: 20, l: 90 }, position: 0 },
                        { color: { h: 0, s: 0, l: 100 }, position: 100 },
                      ],
                    };
                  }
                  if (t.value === 'radial-gradient' && !fx.radialGradient) {
                    base.radialGradient = {
                      shape: 'ellipse',
                      position: { x: 50, y: 50 },
                      stops: [
                        { color: { h: 30, s: 20, l: 85 }, position: 0 },
                        { color: { h: 30, s: 15, l: 95 }, position: 100 },
                      ],
                    };
                  }
                  if (t.value === 'mesh-gradient' && !fx.meshGradient) {
                    base.meshGradient = {
                      stops: [
                        { color: { h: 30, s: 30, l: 80 }, position: { x: 20, y: 20 } },
                        { color: { h: 200, s: 30, l: 80 }, position: { x: 80, y: 30 } },
                        { color: { h: 150, s: 25, l: 85 }, position: { x: 50, y: 80 } },
                      ],
                      animated: true,
                      speed: 0.5,
                    };
                  }
                  if (t.value === 'noise' && !fx.noise) {
                    base.noise = { opacity: 0.05, scale: 1, animated: true };
                  }
                  if (t.value === 'svg-pattern' && !fx.svgPattern) {
                    base.svgPattern = {
                      pattern: 'dots',
                      color: { h: 30, s: 22, l: 63 },
                      opacity: 0.1,
                      scale: 1,
                    };
                  }
                  updateFx(base);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  fx.type === t.value
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                    : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {fx.type === 'solid' && fx.solidColor && (
          <ColorPickerField
            label="Solid Color"
            value={fx.solidColor}
            onChange={(c) => updateFx({ solidColor: c })}
          />
        )}

        {fx.type === 'linear-gradient' && fx.linearGradient && (
          <div className="space-y-3">
            <SliderField
              label="Angle"
              value={fx.linearGradient.angle}
              onChange={(v) =>
                updateFx({ linearGradient: { ...fx.linearGradient!, angle: v } })
              }
              min={0}
              max={360}
              unit="°"
            />
            {fx.linearGradient.stops.map((stop, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <div className="flex-1">
                  <ColorPickerField
                    label={`Stop ${idx + 1}`}
                    value={stop.color}
                    onChange={(c) => updateLinearStop(idx, c)}
                  />
                  <SliderField
                    label="Position"
                    value={stop.position}
                    onChange={(v) => {
                      const stops = [...fx.linearGradient!.stops];
                      stops[idx] = { ...stops[idx], position: v };
                      updateFx({ linearGradient: { ...fx.linearGradient!, stops } });
                    }}
                    min={0}
                    max={100}
                    unit="%"
                  />
                </div>
                {fx.linearGradient!.stops.length > 2 && (
                  <button
                    onClick={() => removeLinearStop(idx)}
                    className="mt-6 p-1.5 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={addLinearStop}
              className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Stop
            </button>
          </div>
        )}

        {fx.type === 'radial-gradient' && fx.radialGradient && (
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Shape
              </label>
              <div className="flex gap-2 mt-1">
                {(['circle', 'ellipse'] as const).map((shape) => (
                  <button
                    key={shape}
                    onClick={() =>
                      updateFx({
                        radialGradient: { ...fx.radialGradient!, shape },
                      })
                    }
                    className={`px-3 py-1 text-xs rounded-lg ${
                      fx.radialGradient!.shape === shape
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-400'
                    }`}
                  >
                    {shape}
                  </button>
                ))}
              </div>
            </div>
            <SliderField
              label="Center X"
              value={fx.radialGradient.position.x}
              onChange={(v) =>
                updateFx({
                  radialGradient: {
                    ...fx.radialGradient!,
                    position: { ...fx.radialGradient!.position, x: v },
                  },
                })
              }
              min={0}
              max={100}
              unit="%"
            />
            <SliderField
              label="Center Y"
              value={fx.radialGradient.position.y}
              onChange={(v) =>
                updateFx({
                  radialGradient: {
                    ...fx.radialGradient!,
                    position: { ...fx.radialGradient!.position, y: v },
                  },
                })
              }
              min={0}
              max={100}
              unit="%"
            />
            {fx.radialGradient.stops.map((stop, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <div className="flex-1">
                  <ColorPickerField
                    label={`Stop ${idx + 1}`}
                    value={stop.color}
                    onChange={(c) => {
                      const stops = [...fx.radialGradient!.stops];
                      stops[idx] = { ...stops[idx], color: c };
                      updateFx({ radialGradient: { ...fx.radialGradient!, stops } });
                    }}
                  />
                  <SliderField
                    label="Position"
                    value={stop.position}
                    onChange={(v) => {
                      const stops = [...fx.radialGradient!.stops];
                      stops[idx] = { ...stops[idx], position: v };
                      updateFx({ radialGradient: { ...fx.radialGradient!, stops } });
                    }}
                    min={0}
                    max={100}
                    unit="%"
                  />
                </div>
                {fx.radialGradient!.stops.length > 2 && (
                  <button
                    onClick={() => {
                      const stops = fx.radialGradient!.stops.filter((_, i) => i !== idx);
                      updateFx({ radialGradient: { ...fx.radialGradient!, stops } });
                    }}
                    className="mt-6 p-1.5 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={() => {
                const stops = [
                  ...fx.radialGradient!.stops,
                  { color: { h: 0, s: 0, l: 50 }, position: 100 },
                ];
                updateFx({ radialGradient: { ...fx.radialGradient!, stops } });
              }}
              className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Stop
            </button>
          </div>
        )}

        {fx.type === 'mesh-gradient' && fx.meshGradient && (
          <div className="space-y-3">
            {fx.meshGradient.stops.map((stop, idx) => (
              <div key={idx} className="space-y-2 pb-3 border-b border-gray-700/30 last:border-0">
                <div className="flex items-start gap-2">
                  <div className="flex-1">
                    <ColorPickerField
                      label={`Point ${idx + 1}`}
                      value={stop.color}
                      onChange={(c) => {
                        const stops = [...fx.meshGradient!.stops];
                        stops[idx] = { ...stops[idx], color: c };
                        updateFx({ meshGradient: { ...fx.meshGradient!, stops } });
                      }}
                    />
                  </div>
                  {fx.meshGradient!.stops.length > 2 && (
                    <button
                      onClick={() => {
                        const stops = fx.meshGradient!.stops.filter((_, i) => i !== idx);
                        updateFx({ meshGradient: { ...fx.meshGradient!, stops } });
                      }}
                      className="mt-6 p-1.5 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <SliderField
                  label="Position X"
                  value={stop.position.x}
                  onChange={(v) => {
                    const stops = [...fx.meshGradient!.stops];
                    stops[idx] = { ...stops[idx], position: { ...stops[idx].position, x: v } };
                    updateFx({ meshGradient: { ...fx.meshGradient!, stops } });
                  }}
                  min={0}
                  max={100}
                  unit="%"
                />
                <SliderField
                  label="Position Y"
                  value={stop.position.y}
                  onChange={(v) => {
                    const stops = [...fx.meshGradient!.stops];
                    stops[idx] = { ...stops[idx], position: { ...stops[idx].position, y: v } };
                    updateFx({ meshGradient: { ...fx.meshGradient!, stops } });
                  }}
                  min={0}
                  max={100}
                  unit="%"
                />
              </div>
            ))}
            <button
              onClick={() => {
                const stops = [
                  ...fx.meshGradient!.stops,
                  { color: { h: 60, s: 30, l: 80 }, position: { x: 50, y: 50 } },
                ];
                updateFx({ meshGradient: { ...fx.meshGradient!, stops } });
              }}
              className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Point
            </button>
            <label className="flex items-center gap-2 text-xs text-gray-400">
              <input
                type="checkbox"
                checked={fx.meshGradient.animated}
                onChange={(e) =>
                  updateFx({
                    meshGradient: { ...fx.meshGradient!, animated: e.target.checked },
                  })
                }
                className="rounded border-gray-600 bg-gray-800 text-blue-500"
              />
              Animated
            </label>
            {fx.meshGradient.animated && (
              <SliderField
                label="Speed"
                value={fx.meshGradient.speed}
                onChange={(v) =>
                  updateFx({ meshGradient: { ...fx.meshGradient!, speed: v } })
                }
                min={0.1}
                max={2}
                step={0.1}
              />
            )}
          </div>
        )}

        {fx.type === 'noise' && fx.noise && (
          <div className="space-y-3">
            <SliderField
              label="Opacity"
              value={fx.noise.opacity}
              onChange={(v) => updateFx({ noise: { ...fx.noise!, opacity: v } })}
              min={0}
              max={0.3}
              step={0.01}
            />
            <SliderField
              label="Scale"
              value={fx.noise.scale}
              onChange={(v) => updateFx({ noise: { ...fx.noise!, scale: v } })}
              min={0.5}
              max={3}
              step={0.1}
            />
            <label className="flex items-center gap-2 text-xs text-gray-400">
              <input
                type="checkbox"
                checked={fx.noise.animated}
                onChange={(e) =>
                  updateFx({ noise: { ...fx.noise!, animated: e.target.checked } })
                }
                className="rounded border-gray-600 bg-gray-800 text-blue-500"
              />
              Animated
            </label>
          </div>
        )}

        {fx.type === 'svg-pattern' && fx.svgPattern && (
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Pattern
              </label>
              <div className="grid grid-cols-3 gap-1.5 mt-2">
                {SVG_PATTERNS.map((p) => (
                  <button
                    key={p}
                    onClick={() =>
                      updateFx({ svgPattern: { ...fx.svgPattern!, pattern: p } })
                    }
                    className={`px-2 py-1 text-xs rounded-lg capitalize ${
                      fx.svgPattern!.pattern === p
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-400'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <ColorPickerField
              label="Pattern Color"
              value={fx.svgPattern.color}
              onChange={(c) => updateFx({ svgPattern: { ...fx.svgPattern!, color: c } })}
            />
            <SliderField
              label="Opacity"
              value={fx.svgPattern.opacity}
              onChange={(v) => updateFx({ svgPattern: { ...fx.svgPattern!, opacity: v } })}
              min={0}
              max={0.5}
              step={0.01}
            />
            <SliderField
              label="Scale"
              value={fx.svgPattern.scale}
              onChange={(v) => updateFx({ svgPattern: { ...fx.svgPattern!, scale: v } })}
              min={0.5}
              max={3}
              step={0.1}
            />
          </div>
        )}
      </div>
    </EditorSection>
  );
}
