import { useCallback, useState, useEffect } from 'react';
import type { HSLColor } from '@/types/theme';
import { hslToHex, hexToHsl, checkContrast } from '@/utils/themeContrast';
import { AlertTriangle, Check, Info } from 'lucide-react';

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
          <input
            type="color"
            value={hslToHex(value)}
            onChange={handleColorInput}
            className="w-10 h-10 rounded-lg border-2 border-gray-600 cursor-pointer bg-transparent [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-md [&::-webkit-color-swatch]:border-none"
          />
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
        <div>
          <label className="text-[10px] text-gray-500 uppercase">H</label>
          <input
            type="range"
            min={0}
            max={360}
            value={value.h}
            onChange={(e) => handleHslChange('h', Number(e.target.value))}
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-blue-500"
            style={{
              background: `linear-gradient(to right, hsl(0,100%,50%), hsl(60,100%,50%), hsl(120,100%,50%), hsl(180,100%,50%), hsl(240,100%,50%), hsl(300,100%,50%), hsl(360,100%,50%))`,
            }}
          />
          <span className="text-[10px] text-gray-500">{value.h}°</span>
        </div>
        <div>
          <label className="text-[10px] text-gray-500 uppercase">S</label>
          <input
            type="range"
            min={0}
            max={100}
            value={value.s}
            onChange={(e) => handleHslChange('s', Number(e.target.value))}
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-blue-500"
          />
          <span className="text-[10px] text-gray-500">{value.s}%</span>
        </div>
        <div>
          <label className="text-[10px] text-gray-500 uppercase">L</label>
          <input
            type="range"
            min={0}
            max={100}
            value={value.l}
            onChange={(e) => handleHslChange('l', Number(e.target.value))}
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-blue-500"
          />
          <span className="text-[10px] text-gray-500">{value.l}%</span>
        </div>
      </div>

      {showAlpha && value.a !== undefined && (
        <div>
          <label className="text-[10px] text-gray-500 uppercase">Alpha</label>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={value.a}
            onChange={(e) => handleHslChange('a', Number(e.target.value))}
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-blue-500"
          />
          <span className="text-[10px] text-gray-500">{Math.round(value.a * 100)}%</span>
        </div>
      )}
    </div>
  );
}
