import React from 'react';
import { Lock, Unlock, Grid3x3, Maximize2, Layers, MousePointer2, Keyboard } from 'lucide-react';

interface FreeeMoveControlsProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  snapEnabled: boolean;
  onToggleSnap: (enabled: boolean) => void;
  gridVisible: boolean;
  onToggleGrid: (visible: boolean) => void;
  selectedElementId?: string;
  onResetPosition?: () => void;
  keyboardActive?: boolean;
}

export const FreeMoveControls: React.FC<FreeeMoveControlsProps> = ({
  enabled,
  onToggle,
  snapEnabled,
  onToggleSnap,
  gridVisible,
  onToggleGrid,
  selectedElementId,
  onResetPosition,
  keyboardActive = false,
}) => {
  return (
    <div className="bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 rounded-lg p-4 mb-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-blue-400" />
          <h3 className="text-sm font-semibold text-white">Free-Move Mode</h3>
          {keyboardActive && (
            <span className="flex items-center gap-1 px-2 py-0.5 bg-emerald-500/20 border border-emerald-500/30 rounded text-[10px] text-emerald-300 font-semibold">
              <Keyboard className="w-3 h-3" />
              Active
            </span>
          )}
        </div>
        <button
          onClick={() => onToggle(!enabled)}
          className={`
            relative inline-flex h-6 w-11 items-center rounded-full transition-colors
            ${enabled ? 'bg-blue-600' : 'bg-slate-600'}
          `}
        >
          <span
            className={`
              inline-block h-4 w-4 transform rounded-full bg-white transition-transform
              ${enabled ? 'translate-x-6' : 'translate-x-1'}
            `}
          />
        </button>
      </div>

      {enabled && (
        <>
          <p className="text-xs text-slate-400 mb-3">
            <MousePointer2 className="w-3 h-3 inline mr-1" />
            Drag panels to reposition. Use 8-point handles to resize from any edge or corner.
          </p>

          <div className="space-y-2">
            {/* Snap to Grid Toggle */}
            <button
              onClick={() => onToggleSnap(!snapEnabled)}
              className={`
                w-full flex items-center justify-between px-3 py-2 rounded-md text-sm
                transition-colors
                ${snapEnabled 
                  ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30' 
                  : 'bg-slate-700/50 text-slate-400 border border-slate-600'
                }
              `}
            >
              <div className="flex items-center gap-2">
                <Grid3x3 className="w-4 h-4" />
                <span>Snap to Grid</span>
              </div>
              {snapEnabled ? (
                <Lock className="w-3 h-3" />
              ) : (
                <Unlock className="w-3 h-3" />
              )}
            </button>

            {/* Grid Overlay Toggle */}
            <button
              onClick={() => onToggleGrid(!gridVisible)}
              className={`
                w-full flex items-center justify-between px-3 py-2 rounded-md text-sm
                transition-colors
                ${gridVisible 
                  ? 'bg-purple-600/20 text-purple-300 border border-purple-500/30' 
                  : 'bg-slate-700/50 text-slate-400 border border-slate-600'
                }
              `}
            >
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4" />
                <span>Show Grid</span>
              </div>
              {gridVisible ? (
                <Lock className="w-3 h-3" />
              ) : (
                <Unlock className="w-3 h-3" />
              )}
            </button>

            {/* Reset Position Button */}
            {selectedElementId && onResetPosition && (
              <button
                onClick={onResetPosition}
                className="
                  w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm
                  bg-slate-700/50 text-slate-300 border border-slate-600
                  hover:bg-slate-700 hover:border-slate-500 transition-colors
                "
              >
                <Maximize2 className="w-4 h-4" />
                <span>Reset Position</span>
              </button>
            )}
          </div>

          {/* Instructions */}
          <div className="mt-3 pt-3 border-t border-slate-700">
            <div className="text-xs text-slate-400 space-y-1">
              <div className="flex items-start gap-2">
                <span className="text-emerald-400 font-mono font-bold">⇧+⌥</span>
                <span><strong className="text-emerald-300">Shift+Alt</strong> to activate drag mode</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-400 font-mono">🖱️</span>
                <span>Click and drag to move panel</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-400 font-mono">↔️</span>
                <span>Drag handles to resize (8 points)</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-purple-400 font-mono">⇧</span>
                <span>Hold Shift to constrain aspect ratio</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-red-400 font-mono">📍</span>
                <span>Red guides show snap alignment</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-purple-400 font-mono">⊞</span>
                <span>Purple grid for precise positioning</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
