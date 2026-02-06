import { useState } from 'react';
import { GlassWater, Sparkles, Droplets, Wind } from 'lucide-react';
import PrecisionSlider from './PrecisionSlider';
import OKLCHColorPicker from './OKLCHColorPicker';

interface GlassmorphismSettings {
  blur: number;
  saturation: number;
  brightness: number;
  contrast: number;
  hueRotate: number;
  opacity: number;
  borderOpacity: number;
  borderColor: { l: number; c: number; h: number; a: number };
  glowIntensity: number;
  glowColor: { l: number; c: number; h: number; a: number };
  noiseOpacity: number;
  refractionIndex: number;
}

interface GlassmorphismControlsProps {
  settings: GlassmorphismSettings;
  onChange: (settings: GlassmorphismSettings) => void;
}

export default function GlassmorphismControls({
  settings,
  onChange
}: GlassmorphismControlsProps) {
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  const presets = [
    {
      id: 'medical-glass',
      name: 'Medical',
      icon: <Droplets className="w-3 h-3" />,
      settings: {
        blur: 20,
        saturation: 1.2,
        brightness: 1.05,
        contrast: 1.1,
        hueRotate: 0,
        opacity: 0.85,
        borderOpacity: 0.3,
        borderColor: { l: 0.9, c: 0.02, h: 280, a: 1 },
        glowIntensity: 0.2,
        glowColor: { l: 0.9, c: 0.1, h: 280, a: 0.3 },
        noiseOpacity: 0.02,
        refractionIndex: 1.5
      }
    },
    {
      id: 'frosted',
      name: 'Frosted',
      icon: <Wind className="w-3 h-3" />,
      settings: {
        blur: 40,
        saturation: 0.9,
        brightness: 1.02,
        contrast: 1.05,
        hueRotate: 0,
        opacity: 0.7,
        borderOpacity: 0.5,
        borderColor: { l: 1, c: 0, h: 0, a: 1 },
        glowIntensity: 0.1,
        glowColor: { l: 1, c: 0, h: 0, a: 0.2 },
        noiseOpacity: 0.05,
        refractionIndex: 1.3
      }
    },
    {
      id: 'crystal',
      name: 'Crystal',
      icon: <Sparkles className="w-3 h-3" />,
      settings: {
        blur: 10,
        saturation: 1.5,
        brightness: 1.1,
        contrast: 1.2,
        hueRotate: 10,
        opacity: 0.95,
        borderOpacity: 0.8,
        borderColor: { l: 0.95, c: 0.05, h: 200, a: 1 },
        glowIntensity: 0.4,
        glowColor: { l: 0.95, c: 0.15, h: 200, a: 0.5 },
        noiseOpacity: 0,
        refractionIndex: 2.0
      }
    }
  ];
  
  const applyPreset = (preset: typeof presets[0]) => {
    setActivePreset(preset.id);
    onChange(preset.settings);
  };
  
  const generateCSS = () => {
    const filters = [
      `blur(${settings.blur}px)`,
      `saturate(${settings.saturation})`,
      `brightness(${settings.brightness})`,
      `contrast(${settings.contrast})`,
      settings.hueRotate !== 0 ? `hue-rotate(${settings.hueRotate}deg)` : null
    ].filter(Boolean).join(' ');
    
    const borderColor = `oklch(${(settings.borderColor.l * 100).toFixed(0)}% ${settings.borderColor.c.toFixed(3)} ${settings.borderColor.h} / ${(settings.borderColor.a * settings.borderOpacity * 100).toFixed(0)}%)`;
    const glowColor = `oklch(${(settings.glowColor.l * 100).toFixed(0)}% ${settings.glowColor.c.toFixed(3)} ${settings.glowColor.h} / ${(settings.glowColor.a * 100).toFixed(0)}%)`;
    
    return {
      backdropFilter: filters,
      WebkitBackdropFilter: filters,
      backgroundColor: `rgba(255, 255, 255, ${settings.opacity * 0.1})`,
      border: `1px solid ${borderColor}`,
      boxShadow: settings.glowIntensity > 0 ? `0 0 ${settings.glowIntensity * 40}px ${glowColor}` : 'none'
    };
  };
  
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <GlassWater className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">
            Refraction & Frosting Engine
          </span>
        </div>
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className={`px-2 py-1 text-[10px] font-semibold rounded ${
            showAdvanced ? 'bg-cyan-500/20 text-cyan-400' : 'bg-gray-800 text-gray-400'
          }`}
        >
          {showAdvanced ? 'Simple' : 'Advanced'}
        </button>
      </div>
      
      {/* Presets */}
      <div className="flex items-center gap-2">
        {presets.map(preset => (
          <button
            key={preset.id}
            onClick={() => applyPreset(preset)}
            className={`flex items-center gap-1 px-3 py-1.5 text-[10px] font-semibold rounded-lg transition-all ${
              activePreset === preset.id
                ? 'bg-cyan-500/30 text-cyan-400 border border-cyan-500/50'
                : 'bg-gray-800/50 text-gray-400 hover:bg-gray-700/50'
            }`}
          >
            {preset.icon}
            {preset.name}
          </button>
        ))}
      </div>
      
      {/* Preview */}
      <div className="relative p-8 bg-gradient-to-br from-purple-600/20 via-blue-600/20 to-pink-600/20 rounded-lg">
        <div 
          className="p-6 rounded-lg"
          style={generateCSS()}
        >
          <div className="space-y-2">
            <div className="h-2 bg-white/20 rounded w-3/4" />
            <div className="h-2 bg-white/20 rounded w-full" />
            <div className="h-2 bg-white/20 rounded w-2/3" />
          </div>
        </div>
      </div>
      
      {/* Core Controls */}
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <PrecisionSlider
            label="Blur (Frosting)"
            value={settings.blur}
            onChange={(v) => onChange({ ...settings, blur: v })}
            min={0}
            max={60}
            step={1}
            unit="px"
            precision={0}
          />
          <PrecisionSlider
            label="Opacity"
            value={settings.opacity}
            onChange={(v) => onChange({ ...settings, opacity: v })}
            min={0}
            max={1}
            step={0.01}
            precision={2}
          />
        </div>
        
        <div className="grid grid-cols-2 gap-3">
          <PrecisionSlider
            label="Saturation (Lens)"
            value={settings.saturation}
            onChange={(v) => onChange({ ...settings, saturation: v })}
            min={0.5}
            max={2}
            step={0.01}
            precision={2}
          />
          <PrecisionSlider
            label="Brightness"
            value={settings.brightness}
            onChange={(v) => onChange({ ...settings, brightness: v })}
            min={0.8}
            max={1.3}
            step={0.01}
            precision={2}
          />
        </div>
      </div>
      
      {/* Advanced Controls */}
      {showAdvanced && (
        <div className="p-3 bg-gray-900/50 rounded-lg border border-gray-700/50 space-y-3">
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
            Advanced Refraction
          </h4>
          
          <div className="grid grid-cols-2 gap-3">
            <PrecisionSlider
              label="Contrast"
              value={settings.contrast}
              onChange={(v) => onChange({ ...settings, contrast: v })}
              min={0.8}
              max={1.5}
              step={0.01}
              precision={2}
            />
            <PrecisionSlider
              label="Hue Rotate"
              value={settings.hueRotate}
              onChange={(v) => onChange({ ...settings, hueRotate: v })}
              min={-180}
              max={180}
              step={1}
              unit="°"
              precision={0}
            />
            <PrecisionSlider
              label="Refraction Index"
              value={settings.refractionIndex}
              onChange={(v) => onChange({ ...settings, refractionIndex: v })}
              min={1}
              max={2.5}
              step={0.01}
              precision={2}
            />
            <PrecisionSlider
              label="Noise Texture"
              value={settings.noiseOpacity}
              onChange={(v) => onChange({ ...settings, noiseOpacity: v })}
              min={0}
              max={0.1}
              step={0.001}
              precision={3}
            />
          </div>
          
          <div className="border-t border-gray-700/30 pt-3">
            <PrecisionSlider
              label="Border Opacity"
              value={settings.borderOpacity}
              onChange={(v) => onChange({ ...settings, borderOpacity: v })}
              min={0}
              max={1}
              step={0.01}
              precision={2}
            />
            <div className="mt-3">
              <OKLCHColorPicker
                label="Border Tint"
                value={settings.borderColor}
                onChange={(c) => onChange({ ...settings, borderColor: { ...c, a: c.a ?? 1 } })}
                showAlpha
              />
            </div>
          </div>
          
          <div className="border-t border-gray-700/30 pt-3">
            <PrecisionSlider
              label="Glow Intensity"
              value={settings.glowIntensity}
              onChange={(v) => onChange({ ...settings, glowIntensity: v })}
              min={0}
              max={1}
              step={0.01}
              precision={2}
            />
            <div className="mt-3">
              <OKLCHColorPicker
                label="Glow Color"
                value={settings.glowColor}
                onChange={(c) => onChange({ ...settings, glowColor: { ...c, a: c.a ?? 1 } })}
                showAlpha
              />
            </div>
          </div>
        </div>
      )}
      
      {/* CSS Output */}
      <div className="p-2 bg-gray-900/50 rounded border border-gray-700/50">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Generated CSS</span>
          <button
            onClick={() => {
              const css = generateCSS();
              const cssString = Object.entries(css)
                .map(([key, value]) => `${key}: ${value};`)
                .join('\n');
              navigator.clipboard.writeText(cssString);
            }}
            className="text-[9px] text-gray-400 hover:text-cyan-400"
          >
            Copy
          </button>
        </div>
        <code className="block text-[9px] font-mono text-cyan-400 space-y-0.5">
          {Object.entries(generateCSS()).map(([key, value]) => (
            <div key={key}>
              {key}: {value};
            </div>
          ))}
        </code>
      </div>
    </div>
  );
}
