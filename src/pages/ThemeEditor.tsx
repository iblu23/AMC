import { useState, useRef, useCallback, useEffect, lazy, Suspense } from 'react';
import { useThemeConfig } from '@/contexts/ThemeConfigContext';

// Lazy load theme editor panels for optimal code splitting
const ColorPalettePanel = lazy(() => import('@/components/theme-editor/ColorPalettePanel'));
const SurfacePanelEditor = lazy(() => import('@/components/theme-editor/SurfacePanelEditor'));
const TypographyPanel = lazy(() => import('@/components/theme-editor/TypographyPanel'));
const ComponentScopingPanel = lazy(() => import('@/components/theme-editor/ComponentScopingPanel'));
const StatefulColorsPanel = lazy(() => import('@/components/theme-editor/StatefulColorsPanel'));
const PremiumBackgroundPanel = lazy(() => import('@/components/theme-editor/PremiumBackgroundPanel'));
const BackgroundEffectsPanel = lazy(() => import('@/components/theme-editor/BackgroundEffectsPanel'));
const EnvironmentEngine = lazy(() => import('@/components/theme-editor/EnvironmentEngine'));
const FontSettingsPanel = lazy(() => import('@/components/theme-editor/FontSettingsPanel'));
const GlobalPaletteManager = lazy(() => import('@/components/theme-editor/GlobalPaletteManager'));
const EffectEnginePanel = lazy(() => import('@/components/theme-editor/EffectEnginePanel'));
const IframePreview = lazy(() => import('@/components/theme-editor/preview/IframePreview'));
const LayoutShufflerPanel = lazy(() => import('@/components/theme-editor/LayoutShufflerPanel'));
const TypographyScaleEngine = lazy(() => import('@/components/theme-editor/TypographyScaleEngine'));
const AnimationSuitePanel = lazy(() => import('@/components/theme-editor/AnimationSuitePanel'));
const ContentAndFiltersPanel = lazy(() => import('@/components/theme-editor/ContentAndFiltersPanel'));
const DeveloperEscapeHatch = lazy(() => import('@/components/theme-editor/DeveloperEscapeHatch'));
const PrecisionDesignPanel = lazy(() => import('@/components/theme-editor/PrecisionDesignPanel'));
const PageSectionOrchestrator = lazy(() => import('@/components/theme-editor/PageSectionOrchestrator'));
import type { ExportFormat } from '@/types/theme';
import {
  Download,
  Upload,
  RotateCcw,
  Palette,
  Eye,
  Settings,
  FileJson,
  FileCode,
  Check,
  Copy,
  X,
  Sparkles,
  PanelLeftClose,
  PanelLeft,
  Type,
  Save,
  Trash2,
  Plus,
  Paintbrush,
  Dice5,
  Layers,
  Zap,
  MessageSquare,
  Code2,
  Globe,
  Layers3,
  Rocket,
  Undo2,
} from 'lucide-react';

type EditorTab = 'colors' | 'surfaces' | 'backgrounds' | 'typography' | 'fonts' | 'components' | 'states' | '3d' | 'palette' | 'effects' | 'layout' | 'typo-scale' | 'animation' | 'content' | 'devtools' | 'precision' | 'environment' | 'orchestrator';

const TABS: Array<{ id: EditorTab; label: string; icon: React.ReactNode; group?: string }> = [
  { id: 'orchestrator', label: 'Pages', icon: <Layers3 className="w-3.5 h-3.5" />, group: 'theme' },
  { id: 'precision', label: 'Precision', icon: <Rocket className="w-3.5 h-3.5" />, group: 'theme' },
  { id: 'palette', label: 'Palette', icon: <Sparkles className="w-3.5 h-3.5" />, group: 'theme' },
  { id: 'effects', label: 'Effects', icon: <Paintbrush className="w-3.5 h-3.5" />, group: 'theme' },
  { id: 'colors', label: 'Colors', icon: <Palette className="w-3.5 h-3.5" />, group: 'theme' },
  { id: 'surfaces', label: 'Surfaces', icon: <Settings className="w-3.5 h-3.5" />, group: 'theme' },
  { id: 'environment', label: 'Environ', icon: <Globe className="w-3.5 h-3.5" />, group: 'theme' },
  { id: 'backgrounds', label: 'BG FX', icon: <Dice5 className="w-3.5 h-3.5" />, group: 'theme' },
  { id: 'typography', label: 'Type', icon: <FileCode className="w-3.5 h-3.5" />, group: 'theme' },
  { id: 'fonts', label: 'Fonts', icon: <Type className="w-3.5 h-3.5" />, group: 'theme' },
  { id: 'components', label: 'Scope', icon: <Eye className="w-3.5 h-3.5" />, group: 'theme' },
  { id: 'states', label: 'States', icon: <Settings className="w-3.5 h-3.5" />, group: 'theme' },
  { id: '3d', label: '3D BG', icon: <Sparkles className="w-3.5 h-3.5" />, group: 'theme' },
  { id: 'layout', label: 'Layout', icon: <Layers className="w-3.5 h-3.5" />, group: 'visual' },
  { id: 'typo-scale', label: 'Scale', icon: <Type className="w-3.5 h-3.5" />, group: 'visual' },
  { id: 'animation', label: 'Motion', icon: <Zap className="w-3.5 h-3.5" />, group: 'visual' },
  { id: 'content', label: 'Content', icon: <MessageSquare className="w-3.5 h-3.5" />, group: 'visual' },
  { id: 'devtools', label: 'Dev', icon: <Code2 className="w-3.5 h-3.5" />, group: 'visual' },
];

export default function ThemeEditor() {
  const {
    theme, isDraftDirty, isEditMode,
    activePresetId, presets, presetsLoading,
    applyPreset, resetToDefault, exportTheme, importTheme,
    saveCurrentAsPreset, updatePresetOnBackend, deletePreset,
    randomizeTheme, enterEditMode, exitEditMode, commitDraftToSite,
  } = useThemeConfig();

  // Enter edit mode on mount, exit on unmount
  useEffect(() => {
    if (!isEditMode) {
      enterEditMode();
    }
    return () => {
      // On unmount, discard draft changes (user must explicitly Apply)
      exitEditMode(true);
    };
     
  }, []);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [savePresetId, setSavePresetId] = useState('');
  const [savePresetName, setSavePresetName] = useState('');
  const [savePresetDesc, setSavePresetDesc] = useState('');
  const [saving, setSaving] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [activeTab, setActiveTab] = useState<EditorTab>('orchestrator');
  const [showExport, setShowExport] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('json');
  const [copied, setCopied] = useState(false);
  const [importError, setImportError] = useState('');
  const [editorCollapsed, setEditorCollapsed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = useCallback(() => {
    const content = exportTheme(exportFormat);
    const blob = new Blob([content], {
      type: exportFormat === 'json' ? 'application/json' : 'text/css',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `theme-${theme.name.toLowerCase().replace(/\s+/g, '-')}.${exportFormat}`;
    a.click();
    URL.revokeObjectURL(url);
  }, [exportTheme, exportFormat, theme.name]);

  const handleApplyToSite = useCallback(async () => {
    setApplying(true);
    try {
      await commitDraftToSite();
      setApplied(true);
      setTimeout(() => setApplied(false), 3000);
    } finally {
      setApplying(false);
    }
  }, [commitDraftToSite]);

  const handleDiscardChanges = useCallback(() => {
    exitEditMode(true);
    // Re-enter edit mode with fresh snapshot
    setTimeout(() => enterEditMode(), 0);
  }, [exitEditMode, enterEditMode]);

  const handleCopy = useCallback(() => {
    const content = exportTheme(exportFormat);
    navigator.clipboard.writeText(content).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [exportTheme, exportFormat]);

  const handleImport = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setImportError('');
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = ev.target?.result as string;
        if (!importTheme(text)) {
          setImportError('Invalid theme file. Ensure it contains valid theme JSON.');
        }
      };
      reader.readAsText(file);
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    [importTheme]
  );

  return (
    <div className="fixed inset-0 z-50 bg-gray-950 flex flex-col">
      {/* ── Top Bar ── */}
      <header className="flex items-center gap-3 px-4 py-2.5 bg-gray-900 border-b border-gray-800 shrink-0">
        <div className="flex items-center gap-2">
          <Palette className="w-5 h-5 text-blue-400" />
          <h1 className="text-sm font-bold text-gray-100">Theme Configuration Engine</h1>
        </div>

        <div className="flex-1" />

        {/* Preset Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-[60vw] scrollbar-thin">
          {presetsLoading ? (
            <span className="text-xs text-gray-500">Loading presets...</span>
          ) : (
            presets.map((preset) => (
              <button
                key={preset.id}
                onClick={() => applyPreset(preset.id)}
                title={preset.description}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                  activePresetId === preset.id
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                    : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200'
                }`}
              >
                {preset.name}
              </button>
            ))
          )}
          {activePresetId === 'custom' && (
            <span className="px-3 py-1 text-xs font-semibold rounded-lg bg-purple-600/20 text-purple-400 border border-purple-500/30 whitespace-nowrap">
              Custom
            </span>
          )}
        </div>

        <div className="w-px h-6 bg-gray-700" />

        {/* Actions */}
        <button
          onClick={randomizeTheme}
          className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-600/80 text-white hover:bg-amber-500 transition-colors"
          title="Randomize all colors"
        >
          <Dice5 className="w-3.5 h-3.5" /> Randomize
        </button>
        <button
          onClick={resetToDefault}
          className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded-lg transition-colors"
          title="Reset to default"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          onClick={() => setShowExport(!showExport)}
          className={`p-1.5 rounded-lg transition-colors ${
            showExport
              ? 'text-blue-400 bg-blue-500/20'
              : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
          }`}
          title="Export theme"
        >
          <Download className="w-4 h-4" />
        </button>
        <label
          className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
          title="Import theme"
        >
          <Upload className="w-4 h-4" />
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImport}
            className="hidden"
          />
        </label>

        <div className="w-px h-6 bg-gray-700" />

        {/* Save / Update / Delete Preset */}
        {activePresetId !== 'custom' && (
          <button
            onClick={async () => {
              setSaving(true);
              await updatePresetOnBackend(activePresetId);
              setSaving(false);
            }}
            disabled={saving}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-600/80 text-white hover:bg-emerald-500 transition-colors disabled:opacity-50"
            title="Save changes to current preset"
          >
            <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save'}
          </button>
        )}
        {activePresetId !== 'custom' && !presets.find(p => p.id === activePresetId)?.isBuiltin && (
          <button
            onClick={async () => {
              if (confirm(`Delete preset "${presets.find(p => p.id === activePresetId)?.name}"?`)) {
                await deletePreset(activePresetId);
              }
            }}
            className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg transition-colors"
            title="Delete this custom preset"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={() => setShowSaveDialog(true)}
          className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-purple-600/80 text-white hover:bg-purple-500 transition-colors"
          title="Save as new preset"
        >
          <Plus className="w-3.5 h-3.5" /> New Preset
        </button>

        <div className="w-px h-6 bg-gray-700" />

        {/* Apply to Site / Discard / Dirty Indicator */}
        {isDraftDirty && (
          <button
            onClick={handleDiscardChanges}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200 transition-colors"
            title="Discard all unsaved changes"
          >
            <Undo2 className="w-3.5 h-3.5" /> Discard
          </button>
        )}
        <button
          onClick={handleApplyToSite}
          disabled={applying || !isDraftDirty}
          className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
            applied
              ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
              : isDraftDirty
              ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-600/30 hover:shadow-blue-500/40 hover:scale-[1.02]'
              : 'bg-gray-800 text-gray-500 cursor-not-allowed'
          } disabled:opacity-60`}
          title={isDraftDirty ? 'Apply changes to the live site' : 'No changes to apply'}
        >
          {applying ? (
            <>
              <Rocket className="w-3.5 h-3.5 animate-pulse" /> Applying...
            </>
          ) : applied ? (
            <>
              <Check className="w-3.5 h-3.5" /> Applied!
            </>
          ) : (
            <>
              <Rocket className="w-3.5 h-3.5" /> Apply to Site
            </>
          )}
        </button>

        {isDraftDirty && (
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" title="Unsaved changes" />
        )}

        <div className="w-px h-6 bg-gray-700" />

        <a
          href="/"
          className="px-3 py-1 text-xs font-semibold rounded-lg bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200 transition-colors no-underline"
        >
          ← Back to Site
        </a>
      </header>

      {/* ── Save As New Preset Dialog ── */}
      {showSaveDialog && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-gray-100">Save as New Preset</h2>
              <button onClick={() => setShowSaveDialog(false)} className="text-gray-400 hover:text-gray-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Preset ID (slug)</label>
                <input
                  type="text"
                  value={savePresetId}
                  onChange={(e) => setSavePresetId(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                  placeholder="my-custom-theme"
                  className="w-full px-3 py-2 text-sm bg-gray-800 border border-gray-700 rounded-lg text-gray-200 placeholder-gray-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Name</label>
                <input
                  type="text"
                  value={savePresetName}
                  onChange={(e) => setSavePresetName(e.target.value)}
                  placeholder="My Custom Theme"
                  className="w-full px-3 py-2 text-sm bg-gray-800 border border-gray-700 rounded-lg text-gray-200 placeholder-gray-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Description (optional)</label>
                <input
                  type="text"
                  value={savePresetDesc}
                  onChange={(e) => setSavePresetDesc(e.target.value)}
                  placeholder="A brief description..."
                  className="w-full px-3 py-2 text-sm bg-gray-800 border border-gray-700 rounded-lg text-gray-200 placeholder-gray-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={() => setShowSaveDialog(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-gray-800 text-gray-400 hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                disabled={!savePresetId || !savePresetName || saving}
                onClick={async () => {
                  setSaving(true);
                  const ok = await saveCurrentAsPreset(savePresetId, savePresetName, savePresetDesc);
                  setSaving(false);
                  if (ok) {
                    setShowSaveDialog(false);
                    setSavePresetId('');
                    setSavePresetName('');
                    setSavePresetDesc('');
                  }
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Saving...' : 'Save Preset'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Export Panel ── */}
      {showExport && (
        <div className="bg-gray-900 border-b border-gray-800 px-4 py-3 shrink-0">
          <div className="flex items-center gap-3 max-w-2xl">
            <div className="flex gap-1">
              <button
                onClick={() => setExportFormat('json')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg ${
                  exportFormat === 'json'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 text-gray-400'
                }`}
              >
                <FileJson className="w-3.5 h-3.5" /> JSON
              </button>
              <button
                onClick={() => setExportFormat('css')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg ${
                  exportFormat === 'css'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 text-gray-400'
                }`}
              >
                <FileCode className="w-3.5 h-3.5" /> CSS
              </button>
            </div>
            <button
              onClick={handleExport}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Download .{exportFormat}
            </button>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy
                </>
              )}
            </button>
            <button
              onClick={() => setShowExport(false)}
              className="p-1 text-gray-500 hover:text-gray-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {importError && (
            <p className="text-xs text-red-400 mt-2">{importError}</p>
          )}
        </div>
      )}

      {/* ── Main Split Layout ── */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Editor */}
        {!editorCollapsed && (
          <div className="w-[480px] shrink-0 flex flex-col bg-gray-950 border-r border-gray-800">
            {/* Tab Bar */}
            <div className="flex flex-col bg-gray-900/50 border-b border-gray-800 shrink-0">
              {/* Theme Group */}
              <div className="flex items-center gap-0.5 px-2 py-1 overflow-x-auto border-b border-gray-800/50">
                <span className="text-[9px] uppercase tracking-wider text-gray-600 mr-1">Theme</span>
                {TABS.filter(t => t.group === 'theme').map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-md whitespace-nowrap transition-all ${
                      activeTab === tab.id
                        ? 'bg-blue-600/20 text-blue-400 shadow-sm'
                        : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800'
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </div>
              {/* Visual Styles Group */}
              <div className="flex items-center gap-0.5 px-2 py-1 overflow-x-auto">
                <span className="text-[9px] uppercase tracking-wider text-purple-500 mr-1">Visual</span>
                {TABS.filter(t => t.group === 'visual').map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-md whitespace-nowrap transition-all ${
                      activeTab === tab.id
                        ? 'bg-purple-600/20 text-purple-400 shadow-sm'
                        : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800'
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
                <div className="flex-1" />
                <button
                  onClick={() => setEditorCollapsed(true)}
                  className="p-1 text-gray-500 hover:text-gray-300 rounded"
                  title="Collapse editor"
                >
                  <PanelLeftClose className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Panel Content */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin">
              <Suspense fallback={
                <div className="flex items-center justify-center h-64">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                </div>
              }>
                {activeTab === 'orchestrator' && <PageSectionOrchestrator />}
                {activeTab === 'precision' && <PrecisionDesignPanel />}
                {activeTab === 'palette' && <GlobalPaletteManager />}
                {activeTab === 'effects' && <EffectEnginePanel />}
                {activeTab === 'colors' && <ColorPalettePanel />}
                {activeTab === 'surfaces' && <SurfacePanelEditor />}
                {activeTab === 'environment' && <EnvironmentEngine />}
                {activeTab === 'backgrounds' && <BackgroundEffectsPanel />}
                {activeTab === 'typography' && <TypographyPanel />}
                {activeTab === 'fonts' && <FontSettingsPanel />}
                {activeTab === 'components' && <ComponentScopingPanel />}
                {activeTab === 'states' && <StatefulColorsPanel />}
                {activeTab === '3d' && <PremiumBackgroundPanel />}
                {activeTab === 'layout' && <LayoutShufflerPanel />}
                {activeTab === 'typo-scale' && <TypographyScaleEngine />}
                {activeTab === 'animation' && <AnimationSuitePanel />}
                {activeTab === 'content' && <ContentAndFiltersPanel />}
                {activeTab === 'devtools' && <DeveloperEscapeHatch />}
              </Suspense>
            </div>

            {/* Theme Info */}
            <div className="px-3 py-2 bg-gray-900/50 border-t border-gray-800 shrink-0">
              <div className="flex items-center justify-between text-[10px] text-gray-500">
                <span>
                  Theme: <strong className="text-gray-400">{theme.name}</strong>
                </span>
                <span>v{theme.version}</span>
              </div>
            </div>
          </div>
        )}

        {/* Collapse toggle when editor is hidden */}
        {editorCollapsed && (
          <button
            onClick={() => setEditorCollapsed(false)}
            className="shrink-0 w-10 flex items-center justify-center bg-gray-900 border-r border-gray-800 text-gray-500 hover:text-gray-300 transition-colors"
            title="Expand editor"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        )}

        {/* Right: Live Preview */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 p-3 overflow-hidden">
            <Suspense fallback={
              <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
              </div>
            }>
              <IframePreview />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
