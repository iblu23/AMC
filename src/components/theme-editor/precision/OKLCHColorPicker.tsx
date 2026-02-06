import { useState, useCallback, useEffect, useRef } from 'react';
import { useThemeEditorStore } from '@/store/themeEditorStore';
import { Pipette, Sliders, Sparkles, Check, AlertTriangle, X } from 'lucide-react';
import PrecisionSlider from './PrecisionSlider';
import {
  type OKLCHColor,
  oklchToCSS,
  oklchToHSL,
  hslToOKLCH,
} from '@/utils/designTokenSync';
import { hslToHex, hexToHsl, checkContrast } from '@/utils/themeContrast';

export type { OKLCHColor };

interface OKLCHColorPickerProps {
  label: string;
  value: OKLCHColor;
  onChange: (color: OKLCHColor) => void;
  showAlpha?: boolean;
  enablePipette?: boolean;
  contrastAgainst?: OKLCHColor;
}

// Convert OKLCH to hex for preview swatch (proper conversion via HSL intermediary)
function oklchToPreviewHex(color: OKLCHColor): string {
  const hsl = oklchToHSL(color);
  return hslToHex(hsl);
}

// Full Color Palette Popover Component
function ColorPalettePopover({
  color,
  onChange,
  onClose,
}: {
  color: OKLCHColor;
  onChange: (color: OKLCHColor) => void;
  onClose: () => void;
}) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const gradientRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
  const [isDraggingGradient, setIsDraggingGradient] = useState(false);
  const [isDraggingHue, setIsDraggingHue] = useState(false);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  // Handle gradient (saturation/lightness) drag
  const handleGradientInteraction = useCallback(
    (e: React.MouseEvent | MouseEvent) => {
      if (!gradientRef.current) return;
      const rect = gradientRef.current.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      // x = chroma (0 to max), y = lightness (1 at top, 0 at bottom)
      const newChroma = x * 0.4;
      const newLightness = 1 - y;
      onChange({ ...color, c: newChroma, l: newLightness });
    },
    [color, onChange]
  );

  // Handle hue bar drag
  const handleHueInteraction = useCallback(
    (e: React.MouseEvent | MouseEvent) => {
      if (!hueRef.current) return;
      const rect = hueRef.current.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const newHue = x * 360;
      onChange({ ...color, h: newHue });
    },
    [color, onChange]
  );

  // Mouse event handlers for gradient
  useEffect(() => {
    if (!isDraggingGradient) return;
    const handleMove = (e: MouseEvent) => handleGradientInteraction(e);
    const handleUp = () => setIsDraggingGradient(false);
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
    return () => {
      document.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseup', handleUp);
    };
  }, [isDraggingGradient, handleGradientInteraction]);

  // Mouse event handlers for hue
  useEffect(() => {
    if (!isDraggingHue) return;
    const handleMove = (e: MouseEvent) => handleHueInteraction(e);
    const handleUp = () => setIsDraggingHue(false);
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
    return () => {
      document.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseup', handleUp);
    };
  }, [isDraggingHue, handleHueInteraction]);

  // Calculate marker positions
  const gradientX = (color.c / 0.4) * 100;
  const gradientY = (1 - color.l) * 100;
  const hueX = (color.h / 360) * 100;

  // Current hue for gradient background
  const hueColor = `oklch(65% 0.25 ${color.h})`;

  return (
    <div
      ref={popoverRef}
      className="absolute z-50 top-full left-0 mt-2 p-3 bg-gray-900 border border-gray-700 rounded-xl shadow-2xl shadow-black/50"
      style={{ width: '280px' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">
          Color Palette
        </span>
        <button
          onClick={onClose}
          className="p-1 hover:bg-gray-800 rounded transition-colors"
        >
          <X className="w-3.5 h-3.5 text-gray-400" />
        </button>
      </div>

      {/* Saturation/Lightness Gradient */}
      <div
        ref={gradientRef}
        className="relative h-40 rounded-lg cursor-crosshair mb-3 border border-gray-700 overflow-hidden"
        style={{
          background: `
            linear-gradient(to top, black, transparent),
            linear-gradient(to right, white, ${hueColor})
          `,
        }}
        onMouseDown={(e) => {
          setIsDraggingGradient(true);
          handleGradientInteraction(e);
        }}
      >
        {/* Position marker */}
        <div
          className="absolute w-4 h-4 border-2 border-white rounded-full shadow-lg pointer-events-none"
          style={{
            left: `${gradientX}%`,
            top: `${gradientY}%`,
            transform: 'translate(-50%, -50%)',
            backgroundColor: oklchToPreviewHex(color),
            boxShadow: '0 0 0 1px rgba(0,0,0,0.5), 0 2px 8px rgba(0,0,0,0.4)',
          }}
        />
      </div>

      {/* Hue Bar */}
      <div
        ref={hueRef}
        className="relative h-4 rounded-full cursor-pointer mb-3 border border-gray-700"
        style={{
          background: 'linear-gradient(to right, oklch(65% 0.25 0), oklch(65% 0.25 60), oklch(65% 0.25 120), oklch(65% 0.25 180), oklch(65% 0.25 240), oklch(65% 0.25 300), oklch(65% 0.25 360))',
        }}
        onMouseDown={(e) => {
          setIsDraggingHue(true);
          handleHueInteraction(e);
        }}
      >
        {/* Hue marker */}
        <div
          className="absolute top-1/2 w-3 h-6 border-2 border-white rounded-sm shadow-lg pointer-events-none"
          style={{
            left: `${hueX}%`,
            transform: 'translate(-50%, -50%)',
            backgroundColor: `oklch(65% 0.25 ${color.h})`,
            boxShadow: '0 0 0 1px rgba(0,0,0,0.3)',
          }}
        />
      </div>

      {/* Quick Presets */}
      <div className="grid grid-cols-10 gap-1">
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((h) => (
          <button
            key={h}
            className="w-5 h-5 rounded border border-gray-600 hover:scale-110 transition-transform"
            style={{ backgroundColor: `oklch(55% 0.18 ${h})` }}
            onClick={() => onChange({ ...color, h })}
            title={`Hue ${h}°`}
          />
        ))}
        {/* Grayscale presets */}
        {[0.95, 0.8, 0.6, 0.4, 0.2, 0.1].map((l) => (
          <button
            key={`l-${l}`}
            className="w-5 h-5 rounded border border-gray-600 hover:scale-110 transition-transform"
            style={{ backgroundColor: `oklch(${l} 0 0)` }}
            onClick={() => onChange({ ...color, c: 0, l })}
            title={`Lightness ${(l * 100).toFixed(0)}%`}
          />
        ))}
      </div>

      {/* Current Value Display */}
      <div className="mt-3 pt-3 border-t border-gray-700 flex items-center gap-2">
        <div
          className="w-8 h-8 rounded-lg border border-gray-600"
          style={{ backgroundColor: oklchToPreviewHex(color) }}
        />
        <div className="flex-1 text-[10px] font-mono text-gray-400">
          <div>{oklchToCSS(color)}</div>
          <div className="text-gray-500">{oklchToPreviewHex(color)}</div>
        </div>
      </div>
    </div>
  );
}

export default function OKLCHColorPicker({
  label,
  value,
  onChange,
  showAlpha = false,
  enablePipette = true,
  contrastAgainst,
}: OKLCHColorPickerProps) {
  const [localColor, setLocalColor] = useState(value);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const { precisionMode } = useThemeEditorStore();
  
  useEffect(() => {
    setLocalColor(value);
  }, [value]);
  
  const handleChange = useCallback((key: keyof OKLCHColor, val: number) => {
    const newColor = { ...localColor, [key]: val };
    setLocalColor(newColor);
    onChange(newColor);
  }, [localColor, onChange]);
  
  const handlePipette = useCallback(async () => {
    if ('EyeDropper' in window) {
      try {
        // @ts-ignore - EyeDropper API is experimental
        const eyeDropper = new window.EyeDropper();
        const result = await eyeDropper.open();
        const hsl = hexToHsl(result.sRGBHex);
        const oklch = hslToOKLCH(hsl);
        setLocalColor(oklch);
        onChange(oklch);
      } catch (err) {
        console.error('EyeDropper failed:', err);
      }
    }
  }, [onChange]);
  
  const cssString = oklchToCSS(localColor);
  const hexPreview = oklchToPreviewHex(localColor);
  
  // Contrast check (convert both to HSL for WCAG calculation)
  const contrast = contrastAgainst
    ? checkContrast(oklchToHSL(localColor), oklchToHSL(contrastAgainst))
    : null;
  
  // Advanced perceptual adjustments
  const handleComplementary = useCallback(() => {
    const newColor = { ...localColor, h: (localColor.h + 180) % 360 };
    setLocalColor(newColor);
    onChange(newColor);
  }, [localColor, onChange]);
  
  const handleAnalogous = useCallback(() => {
    const newColor = { ...localColor, h: (localColor.h + 30) % 360 };
    setLocalColor(newColor);
    onChange(newColor);
  }, [localColor, onChange]);
  
  const handleMatchBrightness = useCallback(() => {
    if (!contrastAgainst) return;
    const newColor = { ...localColor, l: contrastAgainst.l };
    setLocalColor(newColor);
    onChange(newColor);
  }, [localColor, contrastAgainst, onChange]);
  
  const handleNormalizeChroma = useCallback(() => {
    const newColor = { ...localColor, c: Math.min(0.15, localColor.c) };
    setLocalColor(newColor);
    onChange(newColor);
  }, [localColor, onChange]);
  
  return (
    <div className="space-y-3">
      {/* Header with Label and Actions */}
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-gray-300 uppercase tracking-wider">
          {label}
        </label>
        <div className="flex items-center gap-1">
          {contrast && (
            <span
              className={`flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                contrast.aa
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : contrast.aaLarge
                    ? 'bg-amber-500/20 text-amber-400'
                    : 'bg-red-500/20 text-red-400'
              }`}
            >
              {contrast.aa ? (
                <Check className="w-2.5 h-2.5" />
              ) : (
                <AlertTriangle className="w-2.5 h-2.5" />
              )}
              {contrast.ratio}:1
            </span>
          )}
          {enablePipette && 'EyeDropper' in window && (
            <button
              onClick={handlePipette}
              className="p-1 hover:bg-white/5 rounded transition-colors"
              title="Pick color from screen"
            >
              <Pipette className="w-3.5 h-3.5 text-gray-400 hover:text-blue-400" />
            </button>
          )}
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className={`p-1 hover:bg-white/5 rounded transition-colors ${
              showAdvanced ? 'text-blue-400' : 'text-gray-400'
            }`}
            title="Advanced controls"
          >
            <Sliders className="w-3.5 h-3.5" />
          </button>
          {precisionMode && (
            <span className="px-1.5 py-0.5 bg-blue-500/20 text-blue-400 text-[9px] font-bold rounded">
              PRECISION
            </span>
          )}
        </div>
      </div>
      
      {/* Color Preview */}
      <div className="flex items-stretch gap-2 h-16">
        <div className="relative">
          <div 
            className="w-16 h-full rounded-lg border-2 border-gray-600 relative overflow-hidden cursor-pointer group hover:border-blue-500 transition-colors"
            style={{ backgroundColor: hexPreview }}
            onClick={() => setShowPalette(!showPalette)}
            title="Click to open color palette"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <Sparkles className="absolute top-1 right-1 w-3 h-3 text-white/50" />
          </div>
          
          {/* Color Palette Popover */}
          {showPalette && (
            <ColorPalettePopover
              color={localColor}
              onChange={(newColor) => {
                setLocalColor(newColor);
                onChange(newColor);
              }}
              onClose={() => setShowPalette(false)}
            />
          )}
        </div>
        
        {/* OKLCH Values Display */}
        <div className="flex-1 bg-gray-800/50 rounded-lg border border-gray-700 p-2">
          <div className="text-[10px] font-mono text-gray-400 space-y-0.5">
            <div>L: {(localColor.l * 100).toFixed(1)}%</div>
            <div>C: {localColor.c.toFixed(3)}</div>
            <div>H: {localColor.h.toFixed(0)}°</div>
            {showAlpha && <div>A: {((localColor.a || 1) * 100).toFixed(0)}%</div>}
          </div>
        </div>
        
        {/* CSS String + Hex */}
        <div className="flex-1 bg-gray-800/50 rounded-lg border border-gray-700 p-2 flex flex-col justify-between">
          <input
            type="text"
            value={cssString}
            readOnly
            className="w-full bg-transparent text-[10px] font-mono text-blue-400 outline-none"
            onClick={(e) => e.currentTarget.select()}
          />
          <span className="text-[9px] font-mono text-gray-500">{hexPreview}</span>
        </div>
      </div>
      
      {/* Precision Sliders */}
      <div className="space-y-3">
        <PrecisionSlider
          label="Lightness (Perceptual)"
          value={localColor.l}
          onChange={(v) => handleChange('l', v)}
          min={0}
          max={1}
          step={0.01}
          precision={2}
        />
        
        <PrecisionSlider
          label="Chroma (Saturation)"
          value={localColor.c}
          onChange={(v) => handleChange('c', v)}
          min={0}
          max={0.4}
          step={0.001}
          precision={3}
        />
        
        <PrecisionSlider
          label="Hue"
          value={localColor.h}
          onChange={(v) => handleChange('h', v)}
          min={0}
          max={360}
          step={1}
          precision={0}
          unit="°"
        />
        
        {showAlpha && (
          <PrecisionSlider
            label="Alpha"
            value={localColor.a || 1}
            onChange={(v) => handleChange('a', v)}
            min={0}
            max={1}
            step={0.01}
            precision={2}
          />
        )}
      </div>
      
      {/* Advanced Controls */}
      {showAdvanced && (
        <div className="p-3 bg-gray-900/50 rounded-lg border border-gray-700/50 space-y-2">
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
            Perceptual Adjustments
          </h4>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleMatchBrightness}
              className="px-2 py-1 text-[10px] bg-gray-800 hover:bg-gray-700 rounded transition-colors text-gray-300"
            >
              Match Brightness
            </button>
            <button
              onClick={handleNormalizeChroma}
              className="px-2 py-1 text-[10px] bg-gray-800 hover:bg-gray-700 rounded transition-colors text-gray-300"
            >
              Normalize Chroma
            </button>
            <button
              onClick={handleComplementary}
              className="px-2 py-1 text-[10px] bg-gray-800 hover:bg-gray-700 rounded transition-colors text-gray-300"
            >
              Complementary
            </button>
            <button
              onClick={handleAnalogous}
              className="px-2 py-1 text-[10px] bg-gray-800 hover:bg-gray-700 rounded transition-colors text-gray-300"
            >
              Analogous
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
