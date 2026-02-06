import { useCallback, useState, useEffect, useRef, memo } from 'react';
import type { HSLColor } from '@/types/theme';
import { hslToHex, hexToHsl, checkContrast } from '@/utils/themeContrast';
import { AlertTriangle, Check, Info, X } from 'lucide-react';

// Mini draggable slider for HSL values
const MiniDragSlider = memo(function MiniDragSlider({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = '',
  gradient,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  gradient?: string;
}) {
  const [isDragging, setIsDragging] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  const calculateValue = useCallback(
    (clientX: number) => {
      if (!trackRef.current) return value;
      const rect = trackRef.current.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const rawValue = min + x * (max - min);
      const rounded = Math.round(rawValue / step) * step;
      return Math.max(min, Math.min(max, rounded));
    },
    [min, max, step, value]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      setIsDragging(true);
      onChange(calculateValue(e.clientX));
      e.preventDefault();
    },
    [calculateValue, onChange]
  );

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e: MouseEvent) => onChange(calculateValue(e.clientX));
    const handleUp = () => setIsDragging(false);
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
    document.body.style.cursor = 'ew-resize';
    return () => {
      document.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseup', handleUp);
      document.body.style.cursor = 'auto';
    };
  }, [isDragging, calculateValue, onChange]);

  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className="space-y-0.5">
      <label className="text-[10px] text-gray-500 uppercase">{label}</label>
      <div
        ref={trackRef}
        className={`relative h-4 rounded-full cursor-ew-resize ${isDragging ? 'ring-1 ring-blue-500' : ''}`}
        style={{ background: gradient || 'linear-gradient(to right, #374151, #6B7280)' }}
        onMouseDown={handleMouseDown}
      >
        {/* Thumb */}
        <div
          className={`absolute top-1/2 w-3 h-3 -translate-y-1/2 -translate-x-1/2 rounded-full border-2 transition-transform ${
            isDragging
              ? 'bg-blue-500 border-white scale-125 shadow-lg'
              : 'bg-white border-gray-400 hover:border-blue-400'
          }`}
          style={{ left: `${percentage}%` }}
        />
      </div>
      <span className="text-[10px] text-gray-500">{step < 1 ? value.toFixed(2) : value}{unit}</span>
    </div>
  );
});

// Full Color Palette Popover for HSL colors
function HSLColorPalettePopover({
  color,
  onChange,
  onClose,
}: {
  color: HSLColor;
  onChange: (color: HSLColor) => void;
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
      // x = saturation, y = lightness (100 at top, 0 at bottom)
      const newSaturation = Math.round(x * 100);
      const newLightness = Math.round((1 - y) * 100);
      onChange({ ...color, s: newSaturation, l: newLightness });
    },
    [color, onChange]
  );

  // Handle hue bar drag
  const handleHueInteraction = useCallback(
    (e: React.MouseEvent | MouseEvent) => {
      if (!hueRef.current) return;
      const rect = hueRef.current.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const newHue = Math.round(x * 360);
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
  const gradientX = color.s;
  const gradientY = 100 - color.l;
  const hueX = (color.h / 360) * 100;

  return (
    <div
      ref={popoverRef}
      className="absolute z-50 top-full left-0 mt-2 p-3 bg-gray-900 border border-gray-700 rounded-xl shadow-2xl shadow-black/50"
      style={{ width: '260px' }}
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
        className="relative h-36 rounded-lg cursor-crosshair mb-3 border border-gray-700 overflow-hidden"
        style={{
          background: `
            linear-gradient(to top, #000, transparent),
            linear-gradient(to right, #fff, hsl(${color.h}, 100%, 50%))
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
            backgroundColor: hslToHex(color),
            boxShadow: '0 0 0 1px rgba(0,0,0,0.5), 0 2px 8px rgba(0,0,0,0.4)',
          }}
        />
      </div>

      {/* Hue Bar */}
      <div
        ref={hueRef}
        className="relative h-4 rounded-full cursor-pointer mb-3 border border-gray-700"
        style={{
          background: 'linear-gradient(to right, hsl(0,100%,50%), hsl(60,100%,50%), hsl(120,100%,50%), hsl(180,100%,50%), hsl(240,100%,50%), hsl(300,100%,50%), hsl(360,100%,50%))',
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
            backgroundColor: `hsl(${color.h}, 100%, 50%)`,
            boxShadow: '0 0 0 1px rgba(0,0,0,0.3)',
          }}
        />
      </div>

      {/* Quick Hue Presets */}
      <div className="grid grid-cols-12 gap-1 mb-2">
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((h) => (
          <button
            key={h}
            className="w-4 h-4 rounded border border-gray-600 hover:scale-125 transition-transform"
            style={{ backgroundColor: `hsl(${h}, 70%, 50%)` }}
            onClick={() => onChange({ ...color, h })}
            title={`Hue ${h}°`}
          />
        ))}
      </div>

      {/* Grayscale presets */}
      <div className="grid grid-cols-6 gap-1">
        {[95, 80, 60, 40, 20, 5].map((l) => (
          <button
            key={`l-${l}`}
            className="w-full h-4 rounded border border-gray-600 hover:scale-110 transition-transform"
            style={{ backgroundColor: `hsl(0, 0%, ${l}%)` }}
            onClick={() => onChange({ ...color, s: 0, l })}
            title={`${l}% gray`}
          />
        ))}
      </div>

      {/* Current Value Display */}
      <div className="mt-3 pt-3 border-t border-gray-700 flex items-center gap-2">
        <div
          className="w-8 h-8 rounded-lg border border-gray-600"
          style={{ backgroundColor: hslToHex(color) }}
        />
        <div className="flex-1 text-[10px] font-mono text-gray-400">
          <div>hsl({color.h}, {color.s}%, {color.l}%)</div>
          <div className="text-gray-500">{hslToHex(color)}</div>
        </div>
      </div>
    </div>
  );
}

interface ColorPickerFieldProps {
  label: string;
  value: HSLColor;
  onChange: (color: HSLColor) => void;
  contrastAgainst?: HSLColor;
  showAlpha?: boolean;
}

export default function ColorPickerField({
  label,
  value,
  onChange,
  contrastAgainst,
  showAlpha = false,
}: ColorPickerFieldProps) {
  const [hexInput, setHexInput] = useState(hslToHex(value));
  const [showPalette, setShowPalette] = useState(false);

  useEffect(() => {
    setHexInput(hslToHex(value));
  }, [value]);

  const handleColorInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const hex = e.target.value;
      setHexInput(hex);
      const hsl = hexToHsl(hex);
      if (value.a !== undefined) hsl.a = value.a;
      onChange(hsl);
    },
    [onChange, value.a]
  );

  const handleHexBlur = useCallback(() => {
    const cleaned = hexInput.startsWith('#') ? hexInput : '#' + hexInput;
    if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) {
      const hsl = hexToHsl(cleaned);
      if (value.a !== undefined) hsl.a = value.a;
      onChange(hsl);
    } else {
      setHexInput(hslToHex(value));
    }
  }, [hexInput, onChange, value]);

  const handleHslChange = useCallback(
    (key: 'h' | 's' | 'l' | 'a', val: number) => {
      onChange({ ...value, [key]: val });
    },
    [onChange, value]
  );

  const contrast = contrastAgainst ? checkContrast(value, contrastAgainst) : null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">
          {label}
        </label>
        {contrast && (
          <span
            className={`flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${
              contrast.aa
                ? 'bg-emerald-500/20 text-emerald-400'
                : contrast.aaLarge
                  ? 'bg-amber-500/20 text-amber-400'
                  : 'bg-red-500/20 text-red-400'
            }`}
          >
            {contrast.aa ? (
              <Check className="w-3 h-3" />
            ) : contrast.aaLarge ? (
              <Info className="w-3 h-3" />
            ) : (
              <AlertTriangle className="w-3 h-3" />
            )}
            {contrast.ratio}:1 {contrast.level}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="relative">
          {/* Color Swatch - Click to open palette */}
          <div
            className="w-10 h-10 rounded-lg border-2 border-gray-600 cursor-pointer hover:border-blue-500 transition-colors"
            style={{ backgroundColor: hslToHex(value) }}
            onClick={() => setShowPalette(!showPalette)}
            title="Click to open color palette"
          />
          
          {/* Hidden native color input as fallback */}
          <input
            type="color"
            value={hslToHex(value)}
            onChange={handleColorInput}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            style={{ display: 'none' }}
          />
          
          {/* Color Palette Popover */}
          {showPalette && (
            <HSLColorPalettePopover
              color={value}
              onChange={onChange}
              onClose={() => setShowPalette(false)}
            />
          )}
        </div>

        <input
          type="text"
          value={hexInput}
          onChange={(e) => setHexInput(e.target.value)}
          onBlur={handleHexBlur}
          onKeyDown={(e) => e.key === 'Enter' && handleHexBlur()}
          className="flex-1 bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-200 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500"
          placeholder="#000000"
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <MiniDragSlider
          label="H"
          value={value.h}
          onChange={(v) => handleHslChange('h', v)}
          min={0}
          max={360}
          unit="°"
          gradient="linear-gradient(to right, hsl(0,100%,50%), hsl(60,100%,50%), hsl(120,100%,50%), hsl(180,100%,50%), hsl(240,100%,50%), hsl(300,100%,50%), hsl(360,100%,50%))"
        />
        <MiniDragSlider
          label="S"
          value={value.s}
          onChange={(v) => handleHslChange('s', v)}
          min={0}
          max={100}
          unit="%"
          gradient={`linear-gradient(to right, hsl(${value.h},0%,50%), hsl(${value.h},100%,50%))`}
        />
        <MiniDragSlider
          label="L"
          value={value.l}
          onChange={(v) => handleHslChange('l', v)}
          min={0}
          max={100}
          unit="%"
          gradient={`linear-gradient(to right, hsl(${value.h},${value.s}%,0%), hsl(${value.h},${value.s}%,50%), hsl(${value.h},${value.s}%,100%))`}
        />
      </div>

      {showAlpha && value.a !== undefined && (
        <MiniDragSlider
          label="Alpha"
          value={value.a}
          onChange={(v) => handleHslChange('a', v)}
          min={0}
          max={1}
          step={0.01}
          gradient={`linear-gradient(to right, transparent, hsl(${value.h},${value.s}%,${value.l}%))`}
        />
      )}
    </div>
  );
}
