import { useState, useRef, useCallback, useEffect } from 'react';
import { useThemeEditorStore } from '@/store/themeEditorStore';
import { Grip, Lock, Unlock } from 'lucide-react';

interface PrecisionSliderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  precision?: number;
  showKeyboardHints?: boolean;
}

export default function PrecisionSlider({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = '',
  precision = 2,
  showKeyboardHints = true,
}: PrecisionSliderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [localValue, setLocalValue] = useState(value);
  const [isLocked, setIsLocked] = useState(false);
  const dragStartRef = useRef<{ x: number; value: number }>({ x: 0, value: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  
  const { precisionMode, shiftPressed } = useThemeEditorStore();
  
  // Calculate precision step based on shift key
  const currentStep = shiftPressed ? step * 0.1 : step;
  
  useEffect(() => {
    setLocalValue(value);
  }, [value]);
  
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (isLocked) return;
      setIsDragging(true);
      dragStartRef.current = { x: e.clientX, value: localValue };
      e.preventDefault();
    },
    [localValue, isLocked]
  );
  
  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging || isLocked) return;
      
      const deltaX = e.clientX - dragStartRef.current.x;
      const range = max - min;
      const containerWidth = containerRef.current?.offsetWidth || 300;
      
      // Apply precision scaling
      const scaleFactor = precisionMode ? 0.1 : 1;
      const deltaValue = (deltaX / containerWidth) * range * scaleFactor;
      
      const newValue = Math.max(
        min,
        Math.min(max, dragStartRef.current.value + deltaValue)
      );
      
      // Round to step
      const rounded = Math.round(newValue / currentStep) * currentStep;
      setLocalValue(rounded);
      onChange(rounded);
    },
    [isDragging, min, max, currentStep, onChange, precisionMode, isLocked]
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
  
  const handleDirectInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = parseFloat(e.target.value);
      if (!isNaN(val) && val >= min && val <= max) {
        setLocalValue(val);
        onChange(val);
      }
    },
    [min, max, onChange]
  );
  
  const formatValue = (val: number) => {
    return precision === 0 ? Math.round(val).toString() : val.toFixed(precision);
  };
  
  const percentage = ((localValue - min) / (max - min)) * 100;
  
  return (
    <div className="group relative">
      <div className="flex items-center justify-between mb-1">
        <label className="text-[10px] uppercase tracking-widest text-gray-400 font-medium">
          {label}
        </label>
        <div className="flex items-center gap-1">
          {showKeyboardHints && shiftPressed && (
            <span className="text-[9px] text-blue-400 font-mono">PRECISION</span>
          )}
          <button
            onClick={() => setIsLocked(!isLocked)}
            className="p-0.5 rounded hover:bg-white/5 transition-colors"
            title={isLocked ? 'Unlock value' : 'Lock value'}
          >
            {isLocked ? (
              <Lock className="w-3 h-3 text-amber-400" />
            ) : (
              <Unlock className="w-3 h-3 text-gray-500" />
            )}
          </button>
        </div>
      </div>
      
      <div 
        ref={containerRef}
        className="relative h-8 bg-gray-800/50 rounded-md border border-gray-700 overflow-hidden group hover:border-gray-600 transition-colors"
      >
        {/* Progress Fill */}
        <div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 pointer-events-none"
          style={{ width: `${percentage}%` }}
        />
        
        {/* Draggable Area */}
        <div
          className={`absolute inset-0 flex items-center justify-between px-3 ${
            isLocked ? 'cursor-not-allowed opacity-50' : 'cursor-ew-resize'
          }`}
          onMouseDown={handleMouseDown}
        >
          <Grip className="w-3 h-3 text-gray-500" />
          <span className="text-xs font-mono text-gray-300">
            {formatValue(localValue)}{unit}
          </span>
        </div>
        
        {/* Direct Input (appears on hover) */}
        <input
          type="number"
          value={formatValue(localValue)}
          onChange={handleDirectInput}
          min={min}
          max={max}
          step={currentStep}
          disabled={isLocked}
          className="absolute inset-0 w-full h-full bg-transparent text-center text-xs font-mono text-gray-300 opacity-0 hover:opacity-100 focus:opacity-100 transition-opacity outline-none disabled:cursor-not-allowed"
          style={{ WebkitAppearance: 'none', MozAppearance: 'textfield' }}
        />
      </div>
      
      {/* Micro Tick Marks */}
      <div className="flex justify-between mt-0.5 px-1">
        <span className="text-[8px] text-gray-600 font-mono">{min}{unit}</span>
        <span className="text-[8px] text-gray-600 font-mono">{max}{unit}</span>
      </div>
      
      {/* Dragging Indicator */}
      {isDragging && (
        <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-blue-600 text-white text-xs font-mono rounded-md whitespace-nowrap z-50">
          {formatValue(localValue)}{unit}
        </div>
      )}
    </div>
  );
}
