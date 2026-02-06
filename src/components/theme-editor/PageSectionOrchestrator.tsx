/**
 * Page Section Orchestrator
 * 
 * Hierarchical navigation panel for the Theme Editor that mirrors the site-map structure.
 * Allows users to select pages, sections, and individual styleable objects for fine-tuned
 * customization with OKLCH color controls and multi-layer shadow stacking.
 */

import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import { useThemeEditorStore } from '@/store/themeEditorStore';
import {
  SITE_PAGES,
  LUXURY_TONES,
  type SitePage,
  type PageSection,
  type StyleableObject,
  type LuxuryTone,
  getPageById,
} from '@/data/siteMapHierarchy';
import {
  createThemeBroadcastChannel,
  broadcastPageNavigate,
  broadcastSectionFocus,
  broadcastObjectHighlight,
  applyLuxuryTone,
  generateCSSVariablesString,
  exportSiteManifestJSON,
} from '@/utils/oklchStyleResolver';
import ContextualObjectEditor from './ContextualObjectEditor';
import {
  Home,
  Building2,
  Users,
  Sparkles,
  Heart,
  Receipt,
  Newspaper,
  Image,
  Mail,
  CalendarCheck,
  ChevronRight,
  ChevronDown,
  Layers,
  Box,
  Target,
  Wand2,
  Download,
  Copy,
  Check,
  SlidersHorizontal,
  Eye,
  EyeOff,
} from 'lucide-react';

// Icon mapping for pages
const PAGE_ICONS: Record<string, React.ReactNode> = {
  Home: <Home className="w-4 h-4" />,
  Building2: <Building2 className="w-4 h-4" />,
  Users: <Users className="w-4 h-4" />,
  Sparkles: <Sparkles className="w-4 h-4" />,
  Heart: <Heart className="w-4 h-4" />,
  Receipt: <Receipt className="w-4 h-4" />,
  Newspaper: <Newspaper className="w-4 h-4" />,
  Image: <Image className="w-4 h-4" />,
  Mail: <Mail className="w-4 h-4" />,
  CalendarCheck: <CalendarCheck className="w-4 h-4" />,
};

interface OrchestratorState {
  selectedPageId: string | null;
  selectedSectionId: string | null;
  selectedObjectId: string | null;
  expandedPages: Set<string>;
  expandedSections: Set<string>;
  activeLuxuryTone: LuxuryTone | null;
}

export default function PageSectionOrchestrator() {
  const { theme, updateTheme } = useThemeConfig();
  const { setShowBlueprint, showBlueprint, setBlueprintHighlight } = useThemeEditorStore();
  
  const [state, setState] = useState<OrchestratorState>({
    selectedPageId: null,
    selectedSectionId: null,
    selectedObjectId: null,
    expandedPages: new Set(SITE_PAGES.map(p => p.id)),
    expandedSections: new Set(),
    activeLuxuryTone: null,
  });
  
  const [broadcastChannel, setBroadcastChannel] = useState<BroadcastChannel | null>(null);
  const [copied, setCopied] = useState(false);
  const [showTokenPreview, setShowTokenPreview] = useState(false);

  // Hover tooltip state
  const [hoveredObj, setHoveredObj] = useState<{ obj: StyleableObject; page: SitePage; section: PageSection } | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  // Initialize BroadcastChannel
  useEffect(() => {
    const channel = createThemeBroadcastChannel();
    setBroadcastChannel(channel);
    return () => channel?.close();
  }, []);

  // Listen for element picks from IframePreview (CustomEvent on window)
  useEffect(() => {
    const handlePick = (e: Event) => {
      const { pageId, sectionId, objectId } = (e as CustomEvent).detail;
      if (pageId && sectionId && objectId) {
        setState(prev => {
          const newExpandedPages = new Set(prev.expandedPages);
          newExpandedPages.add(pageId);
          const newExpandedSections = new Set(prev.expandedSections);
          newExpandedSections.add(sectionId);
          return {
            ...prev,
            selectedPageId: pageId,
            selectedSectionId: sectionId,
            selectedObjectId: objectId,
            expandedPages: newExpandedPages,
            expandedSections: newExpandedSections,
          };
        });
      }
    };
    window.addEventListener('orchestrator-pick', handlePick);
    return () => window.removeEventListener('orchestrator-pick', handlePick);
  }, []);
  
  // Get current selected items
  const selectedPage = useMemo(() => 
    state.selectedPageId ? getPageById(state.selectedPageId) : null,
  [state.selectedPageId]);
  
  const selectedSection = useMemo(() => 
    selectedPage?.sections.find(s => s.id === state.selectedSectionId),
  [selectedPage, state.selectedSectionId]);
  
  const selectedObject = useMemo(() => 
    selectedSection?.objects.find(o => o.id === state.selectedObjectId),
  [selectedSection, state.selectedObjectId]);
  
  // Select page, toggle expansion, and navigate iframe — single atomic update
  const selectPage = useCallback((page: SitePage) => {
    setState(prev => {
      const newExpandedPages = new Set(prev.expandedPages);
      if (newExpandedPages.has(page.id)) {
        newExpandedPages.delete(page.id);
      } else {
        newExpandedPages.add(page.id);
      }
      return {
        ...prev,
        selectedPageId: page.id,
        selectedSectionId: null,
        selectedObjectId: null,
        expandedPages: newExpandedPages,
      };
    });
    broadcastPageNavigate(broadcastChannel, page.id, page.route);
  }, [broadcastChannel]);
  
  // Select section, toggle expansion, and highlight in preview — single atomic update
  const selectSection = useCallback((pageId: string, section: PageSection) => {
    setState(prev => {
      const newExpandedSections = new Set(prev.expandedSections);
      if (newExpandedSections.has(section.id)) {
        newExpandedSections.delete(section.id);
      } else {
        newExpandedSections.add(section.id);
      }
      return {
        ...prev,
        selectedPageId: pageId,
        selectedSectionId: section.id,
        selectedObjectId: null,
        expandedSections: newExpandedSections,
      };
    });
    broadcastSectionFocus(broadcastChannel, pageId, section.id, section.dataBp);
    setBlueprintHighlight(section.dataBp);
  }, [broadcastChannel, setBlueprintHighlight]);
  
  // Select object and highlight targets
  const selectObject = useCallback((pageId: string, sectionId: string, object: StyleableObject) => {
    setState(prev => ({
      ...prev,
      selectedPageId: pageId,
      selectedSectionId: sectionId,
      selectedObjectId: object.id,
    }));
    
    // Broadcast object highlight
    broadcastObjectHighlight(broadcastChannel, object.id, object.cssTargets);
  }, [broadcastChannel]);
  
  // Apply luxury tone
  const handleApplyTone = useCallback((toneId: LuxuryTone) => {
    const toneConfig = LUXURY_TONES.find(t => t.id === toneId);
    if (!toneConfig) return;
    
    const adjustedTheme = applyLuxuryTone(theme, toneConfig);
    updateTheme(() => adjustedTheme);
    setState(prev => ({ ...prev, activeLuxuryTone: toneId }));
  }, [theme, updateTheme]);
  
  // Copy CSS tokens
  const handleCopyTokens = useCallback(() => {
    const cssString = generateCSSVariablesString(theme);
    navigator.clipboard.writeText(cssString).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [theme]);
  
  // Export site manifest
  const handleExportManifest = useCallback(() => {
    const manifestJson = exportSiteManifestJSON(theme, SITE_PAGES, '1.0.0');
    const blob = new Blob([manifestJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `site-manifest-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [theme]);
  
  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header with Luxury Tone Switcher */}
      <div className="px-3 py-2 bg-gradient-to-r from-purple-900/30 to-blue-900/30 border-b border-gray-700/50 shrink-0">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-purple-400" />
            <span className="text-xs font-bold text-gray-200 uppercase tracking-wider">
              Page Orchestrator
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowBlueprint(!showBlueprint)}
              className={`p-1.5 rounded transition-colors ${
                showBlueprint ? 'bg-blue-500/20 text-blue-400' : 'text-gray-500 hover:text-gray-300'
              }`}
              title={showBlueprint ? 'Hide Blueprint' : 'Show Blueprint'}
            >
              {showBlueprint ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
        
        {/* Luxury Tone Quick-Select */}
        <div className="flex items-center gap-1">
          <Wand2 className="w-3 h-3 text-gray-500" />
          <span className="text-[9px] text-gray-500 uppercase tracking-wider mr-1">Tone:</span>
          {LUXURY_TONES.map(tone => (
            <button
              key={tone.id}
              onClick={() => handleApplyTone(tone.id)}
              title={tone.description}
              className={`px-2 py-0.5 text-[9px] font-semibold rounded transition-all ${
                state.activeLuxuryTone === tone.id
                  ? 'bg-purple-500/30 text-purple-300 ring-1 ring-purple-500/50'
                  : 'bg-gray-800/50 text-gray-500 hover:text-gray-300 hover:bg-gray-800'
              }`}
            >
              {tone.name}
            </button>
          ))}
        </div>
      </div>
      
      {/* Page Tree Navigation */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {SITE_PAGES.map(page => (
          <div key={page.id} className="space-y-0.5">
            {/* Page Header */}
            <button
              onClick={() => selectPage(page)}
              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left transition-all ${
                state.selectedPageId === page.id
                  ? 'bg-blue-500/20 text-blue-300'
                  : 'text-gray-400 hover:bg-gray-800/50 hover:text-gray-200'
              }`}
            >
              <span className={state.selectedPageId === page.id ? 'text-blue-400' : 'text-gray-500'}>
                {PAGE_ICONS[page.icon] || <Box className="w-4 h-4" />}
              </span>
              <span className="flex-1 text-xs font-medium truncate">{page.name}</span>
              <span className="text-[9px] text-gray-600">{page.sections.length}</span>
              {state.expandedPages.has(page.id) ? (
                <ChevronDown className="w-3 h-3 text-gray-500" />
              ) : (
                <ChevronRight className="w-3 h-3 text-gray-500" />
              )}
            </button>
            
            {/* Sections */}
            {state.expandedPages.has(page.id) && (
              <div className="ml-4 pl-2 border-l border-gray-800 space-y-0.5">
                {page.sections.map(section => (
                  <div key={section.id}>
                    {/* Section Header */}
                    <button
                      onClick={() => selectSection(page.id, section)}
                      className={`w-full flex items-center gap-2 px-2 py-1 rounded text-left transition-all ${
                        state.selectedSectionId === section.id
                          ? 'bg-purple-500/20 text-purple-300'
                          : 'text-gray-500 hover:bg-gray-800/30 hover:text-gray-300'
                      }`}
                    >
                      <Layers className="w-3 h-3" />
                      <span className="flex-1 text-[10px] font-medium truncate">{section.name}</span>
                      <code className="text-[8px] text-gray-600 bg-gray-800/50 px-1 rounded">
                        {section.dataBp}
                      </code>
                      {state.expandedSections.has(section.id) ? (
                        <ChevronDown className="w-2.5 h-2.5 text-gray-600" />
                      ) : (
                        <ChevronRight className="w-2.5 h-2.5 text-gray-600" />
                      )}
                    </button>
                    
                    {/* Objects */}
                    {state.expandedSections.has(section.id) && (
                      <div className="ml-3 pl-2 border-l border-gray-800/50 space-y-0.5 mt-0.5">
                        {section.objects.map(obj => (
                          <button
                            key={obj.id}
                            onClick={() => selectObject(page.id, section.id, obj)}
                            onMouseEnter={(e) => {
                              if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
                              const rect = e.currentTarget.getBoundingClientRect();
                              setTooltipPos({ x: rect.right + 8, y: rect.top });
                              hoverTimerRef.current = setTimeout(() => {
                                setHoveredObj({ obj, page, section });
                              }, 300);
                            }}
                            onMouseLeave={() => {
                              if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
                              setHoveredObj(null);
                            }}
                            className={`w-full flex items-center gap-1.5 px-1.5 py-0.5 rounded text-left transition-all ${
                              state.selectedObjectId === obj.id
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'text-gray-600 hover:bg-gray-800/30 hover:text-gray-400'
                            }`}
                          >
                            <Target className="w-2.5 h-2.5" />
                            <span className="flex-1 text-[9px] truncate">{obj.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      
      {/* Selected Object Editor */}
      {selectedObject && state.selectedPageId && state.selectedSectionId && (
        <div className="border-t border-gray-700/50 bg-gray-900/50 p-3 space-y-3 max-h-[55%] overflow-y-auto shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-gray-200">{selectedObject.name}</span>
            </div>
            <button
              onClick={() => setState(prev => ({ ...prev, selectedObjectId: null }))}
              className="text-[9px] text-gray-500 hover:text-gray-300 px-1.5 py-0.5 rounded bg-gray-800/50 hover:bg-gray-800 transition-colors"
            >
              ✕ Close
            </button>
          </div>
          
          <p className="text-[10px] text-gray-500">{selectedObject.description}</p>
          
          <ContextualObjectEditor
            object={selectedObject}
            pageId={state.selectedPageId}
            sectionId={state.selectedSectionId}
          />
        </div>
      )}
      
      {/* Footer Actions */}
      <div className="px-3 py-2 bg-gray-900/80 border-t border-gray-700/50 shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowTokenPreview(!showTokenPreview)}
            className={`flex items-center gap-1 px-2 py-1 text-[9px] font-semibold rounded transition-colors ${
              showTokenPreview
                ? 'bg-purple-500/20 text-purple-400'
                : 'bg-gray-800 text-gray-500 hover:text-gray-300'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            Tokens
          </button>
          <button
            onClick={handleCopyTokens}
            className="flex items-center gap-1 px-2 py-1 text-[9px] font-semibold bg-gray-800 text-gray-500 hover:text-gray-300 rounded transition-colors"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Copied!' : 'Copy CSS'}
          </button>
          <button
            onClick={handleExportManifest}
            className="flex items-center gap-1 px-2 py-1 text-[9px] font-semibold bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 rounded transition-colors"
          >
            <Download className="w-3 h-3" />
            Manifest
          </button>
        </div>
        
        {/* Token Preview */}
        {showTokenPreview && (
          <div className="mt-2 p-2 bg-gray-950 rounded border border-gray-800 max-h-32 overflow-y-auto">
            <pre className="text-[8px] text-gray-400 font-mono whitespace-pre-wrap">
              {generateCSSVariablesString(theme).slice(0, 1000)}...
            </pre>
          </div>
        )}
      </div>
      {/* Hover Tooltip Portal — rendered at document.body to avoid overflow clipping */}
      {hoveredObj && createPortal(
        <div
          className="fixed z-[9999] pointer-events-none"
          style={{
            left: Math.min(tooltipPos.x, window.innerWidth - 300),
            top: Math.min(tooltipPos.y, window.innerHeight - 280),
          }}
        >
          <div className="w-[280px] bg-gray-900 border border-amber-500/40 rounded-xl shadow-2xl shadow-black/60 p-3">
            <div className="flex items-center gap-1 text-[9px] text-gray-500 mb-1.5">
              <span className="text-blue-400 font-semibold">{hoveredObj.page.name}</span>
              <span>›</span>
              <span className="text-purple-400 font-semibold">{hoveredObj.section.name}</span>
              <span>›</span>
              <span className="text-amber-400 font-semibold">{hoveredObj.obj.name}</span>
            </div>
            <div className="text-xs font-bold text-gray-100 mb-1">{hoveredObj.obj.name}</div>
            <p className="text-[10px] text-gray-400 mb-2">{hoveredObj.obj.description}</p>
            <div className="mb-2">
              <span className="text-[8px] text-gray-500 uppercase tracking-wider">CSS Targets</span>
              <div className="flex flex-wrap gap-1 mt-0.5">
                {hoveredObj.obj.cssTargets.map((t, i) => (
                  <code key={i} className="text-[8px] text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded">{t}</code>
                ))}
              </div>
            </div>
            <div>
              <span className="text-[8px] text-gray-500 uppercase tracking-wider">Editable Properties ({hoveredObj.obj.tokenMappings.length})</span>
              <div className="mt-0.5 space-y-0.5 max-h-[120px] overflow-y-auto">
                {hoveredObj.obj.tokenMappings.map((m, i) => (
                  <div key={i} className="flex items-center justify-between py-0.5 px-1.5 bg-gray-800/50 rounded">
                    <span className="text-[9px] text-gray-300">{m.property}</span>
                    <code className="text-[8px] text-purple-400">{m.token}</code>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-2 pt-1.5 border-t border-gray-700/50 text-[9px] text-amber-400/80 text-center">
              Click to open editor
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
