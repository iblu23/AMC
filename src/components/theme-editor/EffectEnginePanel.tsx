import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import ColorPickerField from './ColorPickerField';
import SliderField from './SliderField';
import EditorSection from './EditorSection';
import { VisualStylesEngine } from '@/utils/visualStylesEngine';
import type { ObjectStyleConfig, HSLColor } from '@/types/theme';
import { Sparkles, Box, Layout, Eye } from 'lucide-react';
import { useState } from 'react';

type ObjectType = 'containers' | 'panels';

export default function EffectEnginePanel() {
  const { theme, updateTheme } = useThemeConfig();
  const [activeObject, setActiveObject] = useState<ObjectType>('containers');
  const [previewLive, setPreviewLive] = useState(true);

  const getObjectConfig = (): ObjectStyleConfig => {
    const defaultConfig: ObjectStyleConfig = {
      fill: {
        type: 'solid',
        solidColor: { h: 0, s: 0, l: 100 },
      },
      glow: {
        enabled: false,
        color: { h: 30, s: 22, l: 63 },
        intensity: 0.15,
        blur: 40,
        spread: 1,
      },
      elevation: {
        enabled: false,
        level: 2,
        color: { h: 0, s: 0, l: 0 },
        intensity: 0.15,
      },
      borderRadius: 16,
      backdropBlur: 24,
    };

    if (!theme.visualStyles) return defaultConfig;
    return theme.visualStyles[activeObject] || defaultConfig;
  };

  const updateObjectConfig = (updates: Partial<ObjectStyleConfig>) => {
    updateTheme((prev) => ({
      ...prev,
      visualStyles: {
        containers: prev.visualStyles?.containers || getObjectConfig(),
        panels: prev.visualStyles?.panels || getObjectConfig(),
        ...prev.visualStyles,
        [activeObject]: {
          ...getObjectConfig(),
          ...updates,
        },
      },
    }));
  };

  const config = getObjectConfig();

  const addGradientStop = () => {
    if (config.fill.type === 'linear-gradient' && config.fill.linearGradient) {
      const stops = [...config.fill.linearGradient.stops];
      const lastStop = stops[stops.length - 1];
      stops.push({
        color: { ...lastStop.color },
        position: Math.min(100, lastStop.position + 20),
      });
      updateObjectConfig({
        fill: {
          ...config.fill,
          linearGradient: {
            ...config.fill.linearGradient,
            stops,
          },
        },
      });
    } else if (config.fill.type === 'radial-gradient' && config.fill.radialGradient) {
      const stops = [...config.fill.radialGradient.stops];
      const lastStop = stops[stops.length - 1];
      stops.push({
        color: { ...lastStop.color },
        position: Math.min(100, lastStop.position + 20),
      });
      updateObjectConfig({
        fill: {
          ...config.fill,
          radialGradient: {
            ...config.fill.radialGradient,
            stops,
          },
        },
      });
    }
  };

  const removeGradientStop = (index: number) => {
    if (config.fill.type === 'linear-gradient' && config.fill.linearGradient) {
      const stops = config.fill.linearGradient.stops.filter((_, i) => i !== index);
      if (stops.length >= 2) {
        updateObjectConfig({
          fill: {
            ...config.fill,
            linearGradient: {
              ...config.fill.linearGradient,
              stops,
            },
          },
        });
      }
    } else if (config.fill.type === 'radial-gradient' && config.fill.radialGradient) {
      const stops = config.fill.radialGradient.stops.filter((_, i) => i !== index);
      if (stops.length >= 2) {
        updateObjectConfig({
          fill: {
            ...config.fill,
            radialGradient: {
              ...config.fill.radialGradient,
              stops,
            },
          },
        });
      }
    }
  };

  const updateGradientStop = (index: number, updates: { color?: HSLColor; position?: number }) => {
    if (config.fill.type === 'linear-gradient' && config.fill.linearGradient) {
      const stops = [...config.fill.linearGradient.stops];
      stops[index] = { ...stops[index], ...updates };
      updateObjectConfig({
        fill: {
          ...config.fill,
          linearGradient: {
            ...config.fill.linearGradient,
            stops,
          },
        },
      });
    } else if (config.fill.type === 'radial-gradient' && config.fill.radialGradient) {
      const stops = [...config.fill.radialGradient.stops];
      stops[index] = { ...stops[index], ...updates };
      updateObjectConfig({
        fill: {
          ...config.fill,
          radialGradient: {
            ...config.fill.radialGradient,
            stops,
          },
        },
      });
    }
  };

  const previewStyles = previewLive ? VisualStylesEngine.generateObjectStyleCSS(config) : {};

  return (
    <div className="space-y-3">
      <div className="flex gap-2 mb-3">
        <button
          onClick={() => setActiveObject('containers')}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-all ${
            activeObject === 'containers'
              ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30'
              : 'bg-gray-800/50 text-gray-400 border border-gray-700/50 hover:border-gray-600/50'
          }`}
        >
          <Box className="w-3.5 h-3.5" />
          Containers
        </button>
        <button
          onClick={() => setActiveObject('panels')}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-all ${
            activeObject === 'panels'
              ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30'
              : 'bg-gray-800/50 text-gray-400 border border-gray-700/50 hover:border-gray-600/50'
          }`}
        >
          <Layout className="w-3.5 h-3.5" />
          Panels
        </button>
      </div>

      <EditorSection title="Fill & Gradients" icon={<Sparkles className="w-3.5 h-3.5" />}>
        <div className="space-y-3">
          <div className="flex gap-1">
            <button
              onClick={() => updateObjectConfig({ fill: { type: 'solid', solidColor: { h: 0, s: 0, l: 100 } } })}
              className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                config.fill.type === 'solid'
                  ? 'bg-purple-600/20 text-purple-300 border border-purple-500/30'
                  : 'bg-gray-800/50 text-gray-400 border border-gray-700/50'
              }`}
            >
              Solid
            </button>
            <button
              onClick={() =>
                updateObjectConfig({
                  fill: {
                    type: 'linear-gradient',
                    linearGradient: {
                      angle: 135,
                      stops: [
                        { color: { h: 30, s: 15, l: 95 }, position: 0 },
                        { color: { h: 30, s: 22, l: 63 }, position: 100 },
                      ],
                    },
                  },
                })
              }
              className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                config.fill.type === 'linear-gradient'
                  ? 'bg-purple-600/20 text-purple-300 border border-purple-500/30'
                  : 'bg-gray-800/50 text-gray-400 border border-gray-700/50'
              }`}
            >
              Linear
            </button>
            <button
              onClick={() =>
                updateObjectConfig({
                  fill: {
                    type: 'radial-gradient',
                    radialGradient: {
                      shape: 'ellipse',
                      position: { x: 50, y: 50 },
                      stops: [
                        { color: { h: 30, s: 15, l: 95 }, position: 0 },
                        { color: { h: 30, s: 22, l: 63 }, position: 100 },
                      ],
                    },
                  },
                })
              }
              className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                config.fill.type === 'radial-gradient'
                  ? 'bg-purple-600/20 text-purple-300 border border-purple-500/30'
                  : 'bg-gray-800/50 text-gray-400 border border-gray-700/50'
              }`}
            >
              Radial
            </button>
          </div>

          {config.fill.type === 'solid' && config.fill.solidColor && (
            <ColorPickerField
              label="Fill Color"
              value={config.fill.solidColor}
              onChange={(color) => updateObjectConfig({ fill: { ...config.fill, solidColor: color } })}
            />
          )}

          {config.fill.type === 'linear-gradient' && config.fill.linearGradient && (
            <div className="space-y-2">
              <SliderField
                label="Angle"
                value={config.fill.linearGradient.angle}
                min={0}
                max={360}
                step={1}
                onChange={(angle) =>
                  updateObjectConfig({
                    fill: {
                      ...config.fill,
                      linearGradient: { ...config.fill.linearGradient!, angle },
                    },
                  })
                }
                unit="°"
              />
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">Gradient Stops</span>
                  <button
                    onClick={addGradientStop}
                    className="px-2 py-1 text-[10px] font-semibold rounded bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:border-emerald-400/50"
                  >
                    + Add Stop
                  </button>
                </div>
                {config.fill.linearGradient.stops.map((stop, index) => (
                  <div key={index} className="bg-gray-900/50 rounded-lg p-2 border border-gray-700/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-gray-500">Stop {index + 1}</span>
                      {config.fill.linearGradient!.stops.length > 2 && (
                        <button
                          onClick={() => removeGradientStop(index)}
                          className="text-[10px] text-red-400 hover:text-red-300"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <ColorPickerField
                      label="Color"
                      value={stop.color}
                      onChange={(color) => updateGradientStop(index, { color })}
                    />
                    <SliderField
                      label="Position"
                      value={stop.position}
                      min={0}
                      max={100}
                      step={1}
                      onChange={(position) => updateGradientStop(index, { position })}
                      unit="%"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {config.fill.type === 'radial-gradient' && config.fill.radialGradient && (
            <div className="space-y-2">
              <div className="flex gap-1">
                <button
                  onClick={() =>
                    updateObjectConfig({
                      fill: {
                        ...config.fill,
                        radialGradient: { ...config.fill.radialGradient!, shape: 'circle' },
                      },
                    })
                  }
                  className={`flex-1 px-2 py-1 text-[10px] font-semibold rounded ${
                    config.fill.radialGradient.shape === 'circle'
                      ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30'
                      : 'bg-gray-800/50 text-gray-400'
                  }`}
                >
                  Circle
                </button>
                <button
                  onClick={() =>
                    updateObjectConfig({
                      fill: {
                        ...config.fill,
                        radialGradient: { ...config.fill.radialGradient!, shape: 'ellipse' },
                      },
                    })
                  }
                  className={`flex-1 px-2 py-1 text-[10px] font-semibold rounded ${
                    config.fill.radialGradient.shape === 'ellipse'
                      ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30'
                      : 'bg-gray-800/50 text-gray-400'
                  }`}
                >
                  Ellipse
                </button>
              </div>
              <SliderField
                label="Position X"
                value={config.fill.radialGradient.position.x}
                min={0}
                max={100}
                step={1}
                onChange={(x) =>
                  updateObjectConfig({
                    fill: {
                      ...config.fill,
                      radialGradient: {
                        ...config.fill.radialGradient!,
                        position: { ...config.fill.radialGradient!.position, x },
                      },
                    },
                  })
                }
                unit="%"
              />
              <SliderField
                label="Position Y"
                value={config.fill.radialGradient.position.y}
                min={0}
                max={100}
                step={1}
                onChange={(y) =>
                  updateObjectConfig({
                    fill: {
                      ...config.fill,
                      radialGradient: {
                        ...config.fill.radialGradient!,
                        position: { ...config.fill.radialGradient!.position, y },
                      },
                    },
                  })
                }
                unit="%"
              />
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">Gradient Stops</span>
                  <button
                    onClick={addGradientStop}
                    className="px-2 py-1 text-[10px] font-semibold rounded bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:border-emerald-400/50"
                  >
                    + Add Stop
                  </button>
                </div>
                {config.fill.radialGradient.stops.map((stop, index) => (
                  <div key={index} className="bg-gray-900/50 rounded-lg p-2 border border-gray-700/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-gray-500">Stop {index + 1}</span>
                      {config.fill.radialGradient!.stops.length > 2 && (
                        <button
                          onClick={() => removeGradientStop(index)}
                          className="text-[10px] text-red-400 hover:text-red-300"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <ColorPickerField
                      label="Color"
                      value={stop.color}
                      onChange={(color) => updateGradientStop(index, { color })}
                    />
                    <SliderField
                      label="Position"
                      value={stop.position}
                      min={0}
                      max={100}
                      step={1}
                      onChange={(position) => updateGradientStop(index, { position })}
                      unit="%"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </EditorSection>

      <EditorSection title="Glow & Elevation" icon={<Sparkles className="w-3.5 h-3.5" />}>
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-xs text-gray-300">
            <input
              type="checkbox"
              checked={config.glow.enabled}
              onChange={(e) => updateObjectConfig({ glow: { ...config.glow, enabled: e.target.checked } })}
              className="rounded"
            />
            Enable Glow Effect
          </label>

          {config.glow.enabled && (
            <div className="space-y-2 pl-6 border-l-2 border-purple-500/30">
              <ColorPickerField
                label="Glow Color"
                value={config.glow.color}
                onChange={(color) => updateObjectConfig({ glow: { ...config.glow, color } })}
              />
              <SliderField
                label="Intensity"
                value={config.glow.intensity}
                min={0}
                max={1}
                step={0.01}
                onChange={(intensity) => updateObjectConfig({ glow: { ...config.glow, intensity } })}
              />
              <SliderField
                label="Blur"
                value={config.glow.blur}
                min={0}
                max={80}
                step={1}
                onChange={(blur) => updateObjectConfig({ glow: { ...config.glow, blur } })}
                unit="px"
              />
              <SliderField
                label="Spread"
                value={config.glow.spread}
                min={0}
                max={2}
                step={0.1}
                onChange={(spread) => updateObjectConfig({ glow: { ...config.glow, spread } })}
                unit="px"
              />
              <div className="bg-amber-900/20 rounded p-2 text-[10px] text-amber-300 border border-amber-500/20">
                <strong>Luxury Constraint:</strong> Spread limited to 2px to maintain elegant shadows
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs text-gray-300">
            <input
              type="checkbox"
              checked={config.elevation.enabled}
              onChange={(e) => updateObjectConfig({ elevation: { ...config.elevation, enabled: e.target.checked } })}
              className="rounded"
            />
            Enable 3D Elevation
          </label>

          {config.elevation.enabled && (
            <div className="space-y-2 pl-6 border-l-2 border-blue-500/30">
              <SliderField
                label="Elevation Level"
                value={config.elevation.level}
                min={1}
                max={5}
                step={1}
                onChange={(level) => updateObjectConfig({ elevation: { ...config.elevation, level } })}
              />
              <ColorPickerField
                label="Shadow Color"
                value={config.elevation.color}
                onChange={(color) => updateObjectConfig({ elevation: { ...config.elevation, color } })}
              />
              <SliderField
                label="Intensity"
                value={config.elevation.intensity}
                min={0}
                max={1}
                step={0.01}
                onChange={(intensity) => updateObjectConfig({ elevation: { ...config.elevation, intensity } })}
              />
            </div>
          )}
        </div>
      </EditorSection>

      <EditorSection title="Glass & Shape" icon={<Box className="w-3.5 h-3.5" />}>
        <div className="space-y-2">
          <SliderField
            label="Backdrop Blur"
            value={config.backdropBlur}
            min={0}
            max={48}
            step={1}
            onChange={(backdropBlur) => updateObjectConfig({ backdropBlur })}
            unit="px"
          />
          <SliderField
            label="Border Radius"
            value={config.borderRadius}
            min={0}
            max={48}
            step={1}
            onChange={(borderRadius) => updateObjectConfig({ borderRadius })}
            unit="px"
          />
        </div>
      </EditorSection>

      <EditorSection title="Live Preview" icon={<Eye className="w-3.5 h-3.5" />}>
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-xs text-gray-300">
            <input
              type="checkbox"
              checked={previewLive}
              onChange={(e) => setPreviewLive(e.target.checked)}
              className="rounded"
            />
            Show Live Preview
          </label>

          {previewLive && (
            <div
              className="h-32 rounded-lg border border-gray-700/50 flex items-center justify-center"
              style={previewStyles}
            >
              <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                {activeObject === 'containers' ? 'Container' : 'Panel'} Preview
              </span>
            </div>
          )}

          <div className="bg-blue-900/20 rounded p-2 text-[10px] text-blue-300 border border-blue-500/20">
            Preview reflects current {activeObject} styling with real-time effects
          </div>
        </div>
      </EditorSection>
    </div>
  );
}
