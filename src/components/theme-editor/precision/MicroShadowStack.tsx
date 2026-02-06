import { useState, useCallback } from 'react';
import { Layers, Plus, Trash2, Eye, EyeOff, Copy } from 'lucide-react';
import PrecisionSlider from './PrecisionSlider';
import OKLCHColorPicker from './OKLCHColorPicker';

interface ShadowLayer {
  id: string;
  enabled: boolean;
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: { l: number; c: number; h: number; a: number };
  inset: boolean;
}

interface MicroShadowStackProps {
  label: string;
  layers: ShadowLayer[];
  onChange: (layers: ShadowLayer[]) => void;
  maxLayers?: number;
}

export default function MicroShadowStack({
  label,
  layers,
  onChange,
  maxLayers = 5
}: MicroShadowStackProps) {
  const [expandedLayer, setExpandedLayer] = useState<string | null>(null);
  const [previewEnabled, setPreviewEnabled] = useState(true);
  
  const generateShadowCSS = useCallback((layer: ShadowLayer): string => {
    if (!layer.enabled) return '';
    const inset = layer.inset ? 'inset ' : '';
    const color = `oklch(${(layer.color.l * 100).toFixed(0)}% ${layer.color.c.toFixed(3)} ${layer.color.h} / ${(layer.color.a * 100).toFixed(0)}%)`;
    return `${inset}${layer.x}px ${layer.y}px ${layer.blur}px ${layer.spread}px ${color}`;
  }, []);
  
  const generateFullShadowCSS = useCallback((): string => {
    return layers
      .filter(l => l.enabled)
      .map(l => generateShadowCSS(l))
      .filter(Boolean)
      .join(', ') || 'none';
  }, [layers, generateShadowCSS]);
  
  const addLayer = useCallback(() => {
    if (layers.length >= maxLayers) return;
    
    const newLayer: ShadowLayer = {
      id: `shadow-${Date.now()}`,
      enabled: true,
      x: 0,
      y: layers.length * 2,
      blur: 10 + layers.length * 5,
      spread: 0,
      color: { l: 0, c: 0, h: 0, a: 0.1 + layers.length * 0.05 },
      inset: false
    };
    
    onChange([...layers, newLayer]);
    setExpandedLayer(newLayer.id);
  }, [layers, maxLayers, onChange]);
  
  const removeLayer = useCallback((id: string) => {
    onChange(layers.filter(l => l.id !== id));
    if (expandedLayer === id) setExpandedLayer(null);
  }, [layers, onChange, expandedLayer]);
  
  const updateLayer = useCallback((id: string, updates: Partial<ShadowLayer>) => {
    onChange(layers.map(l => l.id === id ? { ...l, ...updates } : l));
  }, [layers, onChange]);
  
  const duplicateLayer = useCallback((layer: ShadowLayer) => {
    if (layers.length >= maxLayers) return;
    
    const newLayer: ShadowLayer = {
      ...layer,
      id: `shadow-${Date.now()}`,
      y: layer.y + 2
    };
    
    const index = layers.findIndex(l => l.id === layer.id);
    const newLayers = [...layers];
    newLayers.splice(index + 1, 0, newLayer);
    onChange(newLayers);
    setExpandedLayer(newLayer.id);
  }, [layers, maxLayers, onChange]);
  
  const moveLayer = useCallback((id: string, direction: 'up' | 'down') => {
    const index = layers.findIndex(l => l.id === id);
    if (index === -1) return;
    
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= layers.length) return;
    
    const newLayers = [...layers];
    [newLayers[index], newLayers[newIndex]] = [newLayers[newIndex], newLayers[index]];
    onChange(newLayers);
  }, [layers, onChange]);
  
  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-purple-400" />
          <label className="text-xs font-bold text-gray-300 uppercase tracking-wider">
            {label}
          </label>
          <span className="px-1.5 py-0.5 bg-purple-500/20 text-purple-400 text-[9px] font-bold rounded">
            {layers.filter(l => l.enabled).length}/{maxLayers} LAYERS
          </span>
        </div>
        <button
          onClick={() => setPreviewEnabled(!previewEnabled)}
          className="p-1 hover:bg-white/5 rounded transition-colors"
          title={previewEnabled ? 'Hide preview' : 'Show preview'}
        >
          {previewEnabled ? (
            <Eye className="w-3.5 h-3.5 text-gray-400" />
          ) : (
            <EyeOff className="w-3.5 h-3.5 text-gray-400" />
          )}
        </button>
      </div>
      
      {/* Shadow Preview */}
      {previewEnabled && (
        <div className="p-6 bg-gray-800/50 rounded-lg border border-gray-700">
          <div 
            className="w-full h-24 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-lg flex items-center justify-center"
            style={{ boxShadow: generateFullShadowCSS() }}
          >
            <span className="text-xs font-semibold text-gray-400">PREVIEW</span>
          </div>
        </div>
      )}
      
      {/* CSS Output */}
      <div className="p-2 bg-gray-900/50 rounded border border-gray-700/50">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">CSS</span>
          <button
            onClick={() => navigator.clipboard.writeText(`box-shadow: ${generateFullShadowCSS()};`)}
            className="p-0.5 hover:bg-white/5 rounded transition-colors"
            title="Copy CSS"
          >
            <Copy className="w-3 h-3 text-gray-400" />
          </button>
        </div>
        <code className="block text-[10px] font-mono text-blue-400 break-all">
          box-shadow: {generateFullShadowCSS()};
        </code>
      </div>
      
      {/* Shadow Layers */}
      <div className="space-y-2">
        {layers.map((layer, index) => (
          <div key={layer.id} className="border border-gray-700/50 rounded-lg overflow-hidden">
            {/* Layer Header */}
            <div 
              className={`flex items-center justify-between px-3 py-2 bg-gray-800/50 cursor-pointer hover:bg-gray-800/70 transition-colors ${
                expandedLayer === layer.id ? 'border-b border-gray-700/50' : ''
              }`}
              onClick={() => setExpandedLayer(expandedLayer === layer.id ? null : layer.id)}
            >
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={layer.enabled}
                  onChange={(e) => {
                    e.stopPropagation();
                    updateLayer(layer.id, { enabled: e.target.checked });
                  }}
                  className="w-3 h-3 rounded border-gray-600 bg-gray-800 text-purple-500"
                />
                <span className="text-xs font-medium text-gray-300">
                  Layer {index + 1}
                </span>
                {layer.inset && (
                  <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-400 text-[9px] font-bold rounded">
                    INSET
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    duplicateLayer(layer);
                  }}
                  className="p-0.5 hover:bg-white/5 rounded transition-colors"
                  title="Duplicate layer"
                >
                  <Copy className="w-3 h-3 text-gray-400" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeLayer(layer.id);
                  }}
                  className="p-0.5 hover:bg-white/5 rounded transition-colors"
                  title="Delete layer"
                >
                  <Trash2 className="w-3 h-3 text-red-400" />
                </button>
              </div>
            </div>
            
            {/* Layer Controls */}
            {expandedLayer === layer.id && (
              <div className="p-3 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <PrecisionSlider
                    label="X Offset"
                    value={layer.x}
                    onChange={(v) => updateLayer(layer.id, { x: v })}
                    min={-50}
                    max={50}
                    step={1}
                    unit="px"
                    precision={0}
                  />
                  <PrecisionSlider
                    label="Y Offset"
                    value={layer.y}
                    onChange={(v) => updateLayer(layer.id, { y: v })}
                    min={-50}
                    max={50}
                    step={1}
                    unit="px"
                    precision={0}
                  />
                  <PrecisionSlider
                    label="Blur"
                    value={layer.blur}
                    onChange={(v) => updateLayer(layer.id, { blur: v })}
                    min={0}
                    max={100}
                    step={1}
                    unit="px"
                    precision={0}
                  />
                  <PrecisionSlider
                    label="Spread"
                    value={layer.spread}
                    onChange={(v) => updateLayer(layer.id, { spread: v })}
                    min={-50}
                    max={50}
                    step={1}
                    unit="px"
                    precision={0}
                  />
                </div>
                
                <OKLCHColorPicker
                  label="Shadow Color"
                  value={layer.color}
                  onChange={(c) => updateLayer(layer.id, { color: { ...c, a: c.a ?? 1 } })}
                  showAlpha
                />
                
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs text-gray-400">
                    <input
                      type="checkbox"
                      checked={layer.inset}
                      onChange={(e) => updateLayer(layer.id, { inset: e.target.checked })}
                      className="w-3 h-3 rounded border-gray-600 bg-gray-800 text-purple-500"
                    />
                    Inset Shadow
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => moveLayer(layer.id, 'up')}
                      disabled={index === 0}
                      className="px-2 py-1 text-[10px] bg-gray-800 hover:bg-gray-700 rounded disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      ↑ Up
                    </button>
                    <button
                      onClick={() => moveLayer(layer.id, 'down')}
                      disabled={index === layers.length - 1}
                      className="px-2 py-1 text-[10px] bg-gray-800 hover:bg-gray-700 rounded disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      ↓ Down
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      
      {/* Add Layer Button */}
      {layers.length < maxLayers && (
        <button
          onClick={addLayer}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold bg-purple-600/20 text-purple-400 border border-purple-500/30 rounded-lg hover:bg-purple-600/30 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Shadow Layer
        </button>
      )}
    </div>
  );
}
