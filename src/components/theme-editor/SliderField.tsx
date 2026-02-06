import { useState, useRef, useCallback, useEffect } from 'react';

interface SliderFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  showTrack?: boolean;
}

export default function SliderField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = '',
  showTrack = true,
}: SliderFieldProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [localValue, setLocalValue] = useState(value);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  // Calculate value from mouse position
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
      const newValue = calculateValue(e.clientX);
      setLocalValue(newValue);
      onChange(newValue);
      e.preventDefault();
    },
    [calculateValue, onChange]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging) return;
      const newValue = calculateValue(e.clientX);
      setLocalValue(newValue);
      onChange(newValue);
    },
    [isDragging, calculateValue, onChange]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'ew-resize';
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = 'auto';
      };
    }
    return undefined;
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const percentage = ((localValue - min) / (max - min)) * 100;
  const formatValue = step < 1 ? localValue.toFixed(2) : String(Math.round(localValue));

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-gray-400">
          {label}
        </label>
        <span className="text-xs font-mono text-gray-500">
          {formatValue}{unit}
        </span>
      </div>
      
      {/* Custom Draggable Track */}
      <div
        ref={trackRef}
        className={`relative h-6 rounded-lg cursor-ew-resize select-none ${
          isDragging ? 'ring-2 ring-blue-500/50' : ''
        }`}
        onMouseDown={handleMouseDown}
      >
        {/* Background Track */}
        <div className="absolute inset-0 bg-gray-800 rounded-lg border border-gray-700" />
        
        {/* Filled Track */}
        {showTrack && (
          <div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-600/40 to-purple-600/40 rounded-lg pointer-events-none"
            style={{ width: `${percentage}%` }}
          />
        )}
        
        {/* Thumb */}
        <div
          className={`absolute top-1/2 w-4 h-4 -translate-y-1/2 -translate-x-1/2 rounded-full border-2 transition-transform ${
            isDragging
              ? 'bg-blue-500 border-blue-400 scale-125 shadow-lg shadow-blue-500/50'
              : 'bg-gray-300 border-gray-400 hover:bg-blue-400 hover:border-blue-300'
          }`}
          style={{ left: `${percentage}%` }}
        />
        
        {/* Value tooltip when dragging */}
        {isDragging && (
          <div
            className="absolute -top-8 px-2 py-1 bg-blue-600 text-white text-xs font-mono rounded-md whitespace-nowrap pointer-events-none z-50"
            style={{ left: `${percentage}%`, transform: 'translateX(-50%)' }}
          >
            {formatValue}{unit}
          </div>
        )}
      </div>
      
      {/* Min/Max labels */}
      <div className="flex justify-between px-0.5">
        <span className="text-[9px] text-gray-600 font-mono">{min}{unit}</span>
        <span className="text-[9px] text-gray-600 font-mono">{max}{unit}</span>
      </div>
    </div>
  );
}
