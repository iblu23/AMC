import type { PreviewState, PreviewPage, ViewportSize, FocusTarget } from './types';
import { PAGE_LABELS, FOCUS_LABELS } from './types'; // eslint-disable-line no-duplicate-imports
import {
  Monitor,
  Tablet,
  Smartphone,
  Grid3X3,
  Focus,
  Home,
  Info,
  Briefcase,
  Mail,
  LayoutDashboard,
} from 'lucide-react';

interface Props {
  state: PreviewState;
  onChange: (state: PreviewState) => void;
}

const PAGE_ICONS: Record<PreviewPage, React.ReactNode> = {
  home: <Home className="w-3 h-3" />,
  about: <Info className="w-3 h-3" />,
  services: <Briefcase className="w-3 h-3" />,
  contact: <Mail className="w-3 h-3" />,
  dashboard: <LayoutDashboard className="w-3 h-3" />,
};

const VIEWPORT_ICONS: Record<ViewportSize, React.ReactNode> = {
  desktop: <Monitor className="w-3.5 h-3.5" />,
  tablet: <Tablet className="w-3.5 h-3.5" />,
  mobile: <Smartphone className="w-3.5 h-3.5" />,
};

const FOCUS_OPTIONS: FocusTarget[] = ['none', 'navbar', 'hero', 'cards', 'footer', 'sidebar', 'form', 'table'];

export default function PreviewToolbar({ state, onChange }: Props) {
  const set = (partial: Partial<PreviewState>) => onChange({ ...state, ...partial });

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {/* Page Switcher */}
      <div className="flex items-center gap-0.5 bg-gray-800/50 rounded-lg p-0.5">
        {(Object.keys(PAGE_LABELS) as PreviewPage[]).map((page) => (
          <button
            key={page}
            onClick={() => set({ activePage: page })}
            title={PAGE_LABELS[page]}
            className={`flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-md transition-all ${
              state.activePage === page
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-500 hover:text-gray-300 hover:bg-gray-700/50'
            }`}
          >
            {PAGE_ICONS[page]}
            <span className="hidden xl:inline">{PAGE_LABELS[page]}</span>
          </button>
        ))}
      </div>

      <div className="w-px h-5 bg-gray-700/50" />

      {/* Viewport Toggles */}
      <div className="flex items-center gap-0.5 bg-gray-800/50 rounded-lg p-0.5">
        {(Object.keys(VIEWPORT_ICONS) as ViewportSize[]).map((vp) => (
          <button
            key={vp}
            onClick={() => set({ viewport: vp })}
            title={vp.charAt(0).toUpperCase() + vp.slice(1)}
            className={`p-1.5 rounded-md transition-all ${
              state.viewport === vp
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-gray-500 hover:text-gray-300 hover:bg-gray-700/50'
            }`}
          >
            {VIEWPORT_ICONS[vp]}
          </button>
        ))}
      </div>

      <div className="w-px h-5 bg-gray-700/50" />

      {/* Blueprint Mode */}
      <button
        onClick={() => set({ blueprintMode: !state.blueprintMode })}
        title="Blueprint Mode – show structure boundaries"
        className={`flex items-center gap-1 px-2 py-1.5 text-[10px] font-semibold rounded-lg transition-all ${
          state.blueprintMode
            ? 'bg-blue-500/20 text-blue-400 ring-1 ring-blue-500/30'
            : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50'
        }`}
      >
        <Grid3X3 className="w-3.5 h-3.5" />
        <span>Blueprint</span>
      </button>

      {/* Component Focus */}
      <div className="relative group">
        <button
          title="Focus on a specific component"
          className={`flex items-center gap-1 px-2 py-1.5 text-[10px] font-semibold rounded-lg transition-all ${
            state.focusTarget !== 'none'
              ? 'bg-purple-500/20 text-purple-400 ring-1 ring-purple-500/30'
              : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50'
          }`}
        >
          <Focus className="w-3.5 h-3.5" />
          <span>{state.focusTarget === 'none' ? 'Focus' : FOCUS_LABELS[state.focusTarget]}</span>
        </button>
        <div className="absolute top-full left-0 mt-1 bg-gray-900 border border-gray-700 rounded-lg shadow-xl p-1 hidden group-hover:block z-50 min-w-[120px]">
          {FOCUS_OPTIONS.map((target) => (
            <button
              key={target}
              onClick={() => set({ focusTarget: target })}
              className={`w-full text-left px-2.5 py-1.5 text-[10px] font-semibold rounded-md transition-colors ${
                state.focusTarget === target
                  ? 'bg-purple-500/20 text-purple-400'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
              }`}
            >
              {FOCUS_LABELS[target]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
