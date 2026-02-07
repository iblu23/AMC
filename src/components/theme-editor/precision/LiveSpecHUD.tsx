import { useEffect, useState } from 'react';
import { useThemeEditorStore } from '@/store/themeEditorStore';
import { Info, Move, X, Copy, Check, Palette } from 'lucide-react';

interface SpecValue {
  label: string;
  value: string;
  oklchValue?: string;
  unit?: string;
  category: 'color' | 'spacing' | 'shadow' | 'typography' | 'effect' | 'oklch';
}

// Convert RGB string to OKLCH approximation
function rgbToOklch(rgbStr: string): string | null {
  const match = rgbStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!match) return null;
  
  const r = parseInt(match[1]) / 255;
  const g = parseInt(match[2]) / 255;
  const b = parseInt(match[3]) / 255;
  const a = match[4] ? parseFloat(match[4]) : 1;
  
  // Convert to linear RGB
  const toLinear = (c: number) => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  const lr = toLinear(r);
  const lg = toLinear(g);
  const lb = toLinear(b);
  
  // RGB to OKLab
  const l_ = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m_ = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s_ = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  
  const L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_;
  const aLab = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_;
  const bLab = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_;
  
  // OKLab to OKLCH
  const C = Math.sqrt(aLab * aLab + bLab * bLab);
  let H = (Math.atan2(bLab, aLab) * 180) / Math.PI;
  if (H < 0) H += 360;
  
  const alphaStr = a < 1 ? ` / ${(a * 100).toFixed(0)}%` : '';
  return `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${H.toFixed(1)}${alphaStr})`;
}

export default function LiveSpecHUD() {
  const { showSpecHUD, hudPosition, hudValues, setShowSpecHUD, updateHUDPosition } = useThemeEditorStore();
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!showSpecHUD || isDragging) return;
      
      // Get element under cursor
      const elements = document.elementsFromPoint(e.clientX, e.clientY);
      const targetElement = elements.find(el => 
        el.classList.contains('hover-inspectable') ||
        el.closest('[data-theme-element]')
      );
      
      if (targetElement) {
        const computed = window.getComputedStyle(targetElement);
        
        // Extract CSS values with OKLCH conversion for colors
        const bgOklch = rgbToOklch(computed.backgroundColor);
        const textOklch = rgbToOklch(computed.color);
        const borderOklch = rgbToOklch(computed.borderColor);
        
        const specs: Record<string, SpecValue> = {
          backgroundColor: {
            label: 'Background',
            value: computed.backgroundColor,
            oklchValue: bgOklch || undefined,
            category: 'color'
          },
          color: {
            label: 'Text Color',
            value: computed.color,
            oklchValue: textOklch || undefined,
            category: 'color'
          },
          borderColor: {
            label: 'Border Color',
            value: computed.borderColor,
            oklchValue: borderOklch || undefined,
            category: 'color'
          },
          padding: {
            label: 'Padding',
            value: computed.padding,
            category: 'spacing'
          },
          margin: {
            label: 'Margin',
            value: computed.margin,
            category: 'spacing'
          },
          borderRadius: {
            label: 'Border Radius',
            value: computed.borderRadius,
            category: 'spacing'
          },
          boxShadow: {
            label: 'Shadow',
            value: computed.boxShadow !== 'none' ? computed.boxShadow : 'none',
            category: 'shadow'
          },
          backdropFilter: {
            label: 'Backdrop Filter',
            value: computed.backdropFilter !== 'none' ? computed.backdropFilter : 'none',
            category: 'effect'
          },
          filter: {
            label: 'Filter',
            value: computed.filter !== 'none' ? computed.filter : 'none',
            category: 'effect'
          },
          fontSize: {
            label: 'Font Size',
            value: computed.fontSize,
            category: 'typography'
          },
          fontWeight: {
            label: 'Font Weight',
            value: computed.fontWeight,
            category: 'typography'
          },
          lineHeight: {
            label: 'Line Height',
            value: computed.lineHeight,
            category: 'typography'
          },
          zIndex: {
            label: 'Z-Index',
            value: computed.zIndex !== 'auto' ? computed.zIndex : '0',
            category: 'effect'
          }
        };
        
        updateHUDPosition({ 
          x: Math.min(e.clientX + 20, window.innerWidth - 320),
          y: Math.min(e.clientY - 40, window.innerHeight - 400)
        });
        useThemeEditorStore.getState().updateHUDValues(specs);
        
        // Highlight element
        targetElement.classList.add('theme-hud-highlight');
      }
    };
    
    const handleMouseLeave = () => {
      // Remove highlights
      document.querySelectorAll('.theme-hud-highlight').forEach(el => {
        el.classList.remove('theme-hud-highlight');
      });
    };
    
    if (showSpecHUD) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseleave', handleMouseLeave);
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseleave', handleMouseLeave);
      };
    }
    return undefined;
  }, [showSpecHUD, isDragging, updateHUDPosition]);
  
  const handleDragStart = (e: React.MouseEvent) => {
    if (!hudPosition) return;
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - hudPosition.x,
      y: e.clientY - hudPosition.y
    });
  };
  
  const handleDrag = (e: MouseEvent) => {
    if (!isDragging) return;
    updateHUDPosition({
      x: e.clientX - dragOffset.x,
      y: e.clientY - dragOffset.y
    });
  };
  
  const handleDragEnd = () => {
    setIsDragging(false);
  };
  
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleDrag);
      document.addEventListener('mouseup', handleDragEnd);
      return () => {
        document.removeEventListener('mousemove', handleDrag);
        document.removeEventListener('mouseup', handleDragEnd);
      };
    }
    return undefined;
  }, [isDragging, dragOffset.x, dragOffset.y]);
  
  const [copied, setCopied] = useState(false);
  const [showOklch, setShowOklch] = useState(true);
  
  const handleCopySpecs = () => {
    const specsText = Object.entries(hudValues)
      .map(([key, spec]) => {
        if (!spec) return '';
        const oklchPart = spec.oklchValue ? `\n  /* OKLCH: ${spec.oklchValue} */` : '';
        return `${key}: ${spec.value};${oklchPart}`;
      })
      .filter(Boolean)
      .join('\n');
    
    navigator.clipboard.writeText(specsText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  
  if (!showSpecHUD || !hudPosition) return null;
  
  const categories = Object.entries(hudValues).reduce((acc, [key, spec]) => {
    if (!spec || !spec.category) return acc;
    if (!acc[spec.category]) acc[spec.category] = [];
    acc[spec.category].push({ key, ...spec });
    return acc;
  }, {} as Record<string, Array<SpecValue & { key: string }>>);
  
  return (
    <>
      {/* Global styles for highlighting */}
      <style>{`
        .theme-hud-highlight {
          outline: 2px solid rgba(59, 130, 246, 0.5) !important;
          outline-offset: 2px !important;
          transition: outline 0.2s ease !important;
        }
      `}</style>
      
      {/* HUD Panel */}
      <div
        className="fixed z-[9999] w-80 bg-gray-900/95 backdrop-blur-lg border border-blue-500/30 rounded-lg shadow-2xl shadow-blue-500/20 overflow-hidden"
        style={{
          left: `${hudPosition.x}px`,
          top: `${hudPosition.y}px`,
          pointerEvents: 'auto'
        }}
      >
        {/* Header */}
        <div 
          className="flex items-center justify-between px-3 py-2 bg-gradient-to-r from-blue-600/20 to-purple-600/20 border-b border-gray-700/50 cursor-move"
          onMouseDown={handleDragStart}
        >
          <div className="flex items-center gap-2">
            <Info className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-xs font-bold text-gray-200">LIVE SPEC-HUD</span>
          </div>
          <div className="flex items-center gap-1">
            <Move className="w-3.5 h-3.5 text-gray-500" />
            <button
              onClick={() => setShowSpecHUD(false)}
              className="p-0.5 hover:bg-white/10 rounded transition-colors"
            >
              <X className="w-3.5 h-3.5 text-gray-400" />
            </button>
          </div>
        </div>
        
        {/* Specs Grid */}
        <div className="p-3 space-y-3 max-h-[400px] overflow-y-auto">
          {Object.entries(categories).map(([category, specs]) => (
            <div key={category} className="space-y-1">
              <h4 className="text-[9px] font-bold uppercase tracking-wider text-gray-500">
                {category}
              </h4>
              <div className="space-y-0.5">
                {specs.map(spec => (
                  <div key={spec.key} className="space-y-0.5">
                    <div className="flex items-center justify-between py-0.5">
                      <span className="text-[10px] text-gray-400">{spec.label}:</span>
                      <span className="text-[10px] font-mono text-blue-400 max-w-[180px] truncate">
                        {spec.value}{spec.unit || ''}
                      </span>
                    </div>
                    {showOklch && spec.oklchValue && (
                      <div className="flex items-center gap-1 pl-2">
                        <Palette className="w-2.5 h-2.5 text-purple-400" />
                        <span className="text-[9px] font-mono text-purple-400">
                          {spec.oklchValue}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        
        {/* Quick Actions */}
        <div className="px-3 py-2 bg-gray-800/50 border-t border-gray-700/50">
          <div className="flex items-center justify-between">
            <button 
              onClick={handleCopySpecs}
              className="flex items-center gap-1 px-2 py-1 text-[9px] font-semibold bg-blue-600/20 text-blue-400 rounded hover:bg-blue-600/30 transition-colors"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied!' : 'Copy Specs'}
            </button>
            <button 
              onClick={() => setShowOklch(!showOklch)}
              className={`flex items-center gap-1 px-2 py-1 text-[9px] font-semibold rounded transition-colors ${
                showOklch 
                  ? 'bg-purple-600/30 text-purple-300' 
                  : 'bg-purple-600/20 text-purple-400 hover:bg-purple-600/30'
              }`}
            >
              <Palette className="w-3 h-3" />
              OKLCH {showOklch ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
