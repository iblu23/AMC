import { useState, useCallback } from 'react';
import { useVisualStylesStore } from '@/stores/visualStylesStore';
import { Code2, FileJson, Copy, Check, Download, Upload, AlertTriangle, RotateCcw } from 'lucide-react';
import EditorSection from './EditorSection';
import TailwindExportPanel from './TailwindExportPanel';

export default function DeveloperEscapeHatch() {
  const { 
    customStyles, 
    setCustomStyles, 
    exportManifest,
    importManifest,
    resetToDefaults,
  } = useVisualStylesStore();

  const [copied, setCopied] = useState(false);
  const [manifestView, setManifestView] = useState(false);
  const [importError, setImportError] = useState('');

  const manifest = exportManifest();
  const manifestJson = JSON.stringify(manifest, null, 2);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(manifestJson).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [manifestJson]);

  const handleDownload = useCallback(() => {
    const blob = new Blob([manifestJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'site-manifest-2.0-luxury.json';
    a.click();
    URL.revokeObjectURL(url);
  }, [manifestJson]);

  const handleImport = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const json = JSON.parse(ev.target?.result as string);
        if (json.version && json.theme && json.structure) {
          importManifest(json);
        } else {
          setImportError('Invalid manifest structure');
        }
      } catch {
        setImportError('Failed to parse JSON');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }, [importManifest]);

  return (
    <div className="space-y-4">
      {/* Custom CSS Injection */}
      <EditorSection title="Custom CSS Injection" icon={<Code2 className="w-4 h-4" />}>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">Enable Custom Styles</span>
            <button
              onClick={() => setCustomStyles({ enabled: !customStyles.enabled })}
              className={`w-10 h-5 rounded-full transition-colors ${
                customStyles.enabled ? 'bg-emerald-600' : 'bg-gray-700'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  customStyles.enabled ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          <div>
            <label className="block text-[10px] text-gray-500 mb-1">Custom CSS</label>
            <textarea
              value={customStyles.customCSS}
              onChange={(e) => setCustomStyles({ customCSS: e.target.value })}
              placeholder={`.my-custom-class {
  /* Your CSS here */
}`}
              className="w-full h-32 px-3 py-2 text-xs font-mono bg-gray-900 border border-gray-700 rounded-lg text-gray-300 placeholder-gray-600 focus:border-blue-500 focus:outline-none resize-none"
              spellCheck={false}
            />
          </div>

          <div>
            <label className="block text-[10px] text-gray-500 mb-1">Tailwind Class Injection</label>
            <textarea
              value={customStyles.tailwindClasses}
              onChange={(e) => setCustomStyles({ tailwindClasses: e.target.value })}
              placeholder="bg-gradient-to-br from-purple-500/10 to-amber-500/10 backdrop-blur-xl"
              className="w-full h-16 px-3 py-2 text-xs font-mono bg-gray-900 border border-gray-700 rounded-lg text-gray-300 placeholder-gray-600 focus:border-blue-500 focus:outline-none resize-none"
              spellCheck={false}
            />
            <p className="text-[10px] text-gray-500 mt-1">
              These classes will be applied to the root container via JIT compilation.
            </p>
          </div>

          {customStyles.enabled && (customStyles.customCSS || customStyles.tailwindClasses) && (
            <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-900/20 border border-emerald-700/30">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-[10px] text-emerald-400">Custom styles active</span>
            </div>
          )}
        </div>
      </EditorSection>

      {/* Site Manifest Output */}
      <EditorSection title="Site Manifest (2.0-Luxury)" icon={<FileJson className="w-4 h-4" />}>
        <div className="space-y-3">
          <p className="text-[10px] text-gray-500">
            Export your complete Visual Styles configuration as a JSON manifest.
          </p>

          {/* Actions */}
          <div className="flex gap-2">
            <button
              onClick={() => setManifestView(!manifestView)}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                manifestView
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }`}
            >
              <FileJson className="w-3.5 h-3.5" />
              {manifestView ? 'Hide' : 'View'} Manifest
            </button>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-gray-800 text-gray-400 hover:bg-gray-700 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-emerald-600/80 text-white hover:bg-emerald-500 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
          </div>

          {/* Manifest Preview */}
          {manifestView && (
            <div className="mt-2 p-3 rounded-xl bg-gray-900 border border-gray-700/50 max-h-80 overflow-auto scrollbar-thin">
              <pre className="text-[10px] text-gray-400 font-mono whitespace-pre">
                {manifestJson}
              </pre>
            </div>
          )}

          {/* Import */}
          <div className="pt-3 border-t border-gray-700/50">
            <label className="flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg bg-gray-800 text-gray-400 hover:bg-gray-700 transition-colors cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Import Manifest
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
              />
            </label>
            {importError && (
              <div className="flex items-center gap-1.5 mt-2 text-[10px] text-red-400">
                <AlertTriangle className="w-3 h-3" />
                {importError}
              </div>
            )}
          </div>

          {/* Reset */}
          <div className="pt-3 border-t border-gray-700/50">
            <button
              onClick={() => {
                if (confirm('Reset all Visual Styles settings to defaults?')) {
                  resetToDefaults();
                }
              }}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-red-900/20 text-red-400 hover:bg-red-900/30 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset to Defaults
            </button>
          </div>
        </div>
      </EditorSection>

      {/* Schema Reference */}
      <EditorSection title="Manifest Schema" icon={<Code2 className="w-4 h-4" />}>
        <div className="p-3 rounded-xl bg-gray-900/50 border border-gray-700/30">
          <pre className="text-[9px] text-gray-500 font-mono whitespace-pre overflow-x-auto">
{`{
  "version": "2.0-Luxury",
  "theme": {
    "palette": {
      "primary": "hsl(30, 22%, 63%)",
      "text": "hsl(30, 25%, 15%)",
      "medical_white": "hsl(30, 15%, 95%)"
    },
    "effects": {
      "glass_blur": "24px",
      "glow_intensity": "0.4",
      "radius": "24px"
    },
    "typography": {
      "heading_font": "Playfair Display",
      "scale_ratio": 1.618,
      "kerning": "0.05em"
    }
  },
  "structure": {
    "sections": [
      { "type": "Hero", "id": "...", "settings": {...} }
    ]
  }
}`}
          </pre>
        </div>
      </EditorSection>

      {/* Tailwind JIT Export */}
      <TailwindExportPanel />
    </div>
  );
}
