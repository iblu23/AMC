import { useState, useRef, useCallback } from 'react';
import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import ColorPalettePanel from '@/components/theme-editor/ColorPalettePanel';
import SurfacePanelEditor from '@/components/theme-editor/SurfacePanelEditor';
import TypographyPanel from '@/components/theme-editor/TypographyPanel';
import ComponentScopingPanel from '@/components/theme-editor/ComponentScopingPanel';
import StatefulColorsPanel from '@/components/theme-editor/StatefulColorsPanel';
import PremiumBackgroundPanel from '@/components/theme-editor/PremiumBackgroundPanel';
import FontSettingsPanel from '@/components/theme-editor/FontSettingsPanel';
import MultiPagePreview from '@/components/theme-editor/preview/MultiPagePreview';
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
} from 'lucide-react';

type EditorTab = 'colors' | 'surfaces' | 'typography' | 'fonts' | 'components' | 'states' | '3d';

const TABS: Array<{ id: EditorTab; label: string; icon: React.ReactNode }> = [
  { id: 'colors', label: 'Colors', icon: <Palette className="w-3.5 h-3.5" /> },
  { id: 'surfaces', label: 'Surfaces', icon: <Settings className="w-3.5 h-3.5" /> },
  { id: 'typography', label: 'Type', icon: <FileCode className="w-3.5 h-3.5" /> },
  { id: 'fonts', label: 'Fonts', icon: <Type className="w-3.5 h-3.5" /> },
  { id: 'components', label: 'Scope', icon: <Eye className="w-3.5 h-3.5" /> },
  { id: 'states', label: 'States', icon: <Settings className="w-3.5 h-3.5" /> },
  { id: '3d', label: '3D BG', icon: <Sparkles className="w-3.5 h-3.5" /> },
];

export default function ThemeEditor() {
  const {
    theme, activePresetId, presets, presetsLoading,
    applyPreset, resetToDefault, exportTheme, importTheme,
    saveCurrentAsPreset, updatePresetOnBackend, deletePreset,
  } = useThemeConfig();
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [savePresetId, setSavePresetId] = useState('');
  const [savePresetName, setSavePresetName] = useState('');
  const [savePresetDesc, setSavePresetDesc] = useState('');
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<EditorTab>('colors');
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
            <div className="flex items-center gap-0.5 px-2 py-1.5 bg-gray-900/50 border-b border-gray-800 shrink-0 overflow-x-auto">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all ${
                    activeTab === tab.id
                      ? 'bg-blue-600/20 text-blue-400 shadow-sm'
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

            {/* Panel Content */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin">
              {activeTab === 'colors' && <ColorPalettePanel />}
              {activeTab === 'surfaces' && <SurfacePanelEditor />}
              {activeTab === 'typography' && <TypographyPanel />}
              {activeTab === 'fonts' && <FontSettingsPanel />}
              {activeTab === 'components' && <ComponentScopingPanel />}
              {activeTab === 'states' && <StatefulColorsPanel />}
              {activeTab === '3d' && <PremiumBackgroundPanel />}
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
            <MultiPagePreview />
          </div>
        </div>
      </div>
    </div>
  );
}
