import { useState, useMemo, useCallback } from 'react';
import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import EditorSection from './EditorSection';
import { Download, Copy, Check, FileCode } from 'lucide-react';
import { generateTailwindExtensionInline } from '@/utils/designTokenSync';
import { hslToHex } from '@/utils/themeContrast';

export default function TailwindExportPanel() {
  const { theme } = useThemeConfig();
  const [copied, setCopied] = useState(false);

  const tailwindConfig = useMemo(
    () => generateTailwindExtensionInline(theme, hslToHex),
    [theme]
  );

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(tailwindConfig).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [tailwindConfig]);

  const handleDownload = useCallback(() => {
    const blob = new Blob([tailwindConfig], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tailwind.theme-extension.js`;
    a.click();
    URL.revokeObjectURL(url);
  }, [tailwindConfig]);

  return (
    <EditorSection title="Tailwind JIT Export" icon={<FileCode className="w-4 h-4" />}>
      <div className="space-y-3 pt-3">
        <p className="text-[10px] text-gray-500 leading-relaxed">
          Auto-generated Tailwind config extension from the current theme manifest.
          Import this in your <code className="text-blue-400">tailwind.config.js</code> to
          use theme tokens as utility classes.
        </p>

        <div className="relative">
          <pre className="p-3 bg-gray-900 rounded-lg border border-gray-700 text-[10px] font-mono text-gray-300 overflow-auto max-h-64 leading-relaxed">
            {tailwindConfig}
          </pre>
          <div className="absolute top-2 right-2 flex gap-1">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" /> Copy
                </>
              )}
            </button>
            <button
              onClick={handleDownload}
              className="flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 transition-colors"
            >
              <Download className="w-3 h-3" /> .js
            </button>
          </div>
        </div>

        <div className="p-2 bg-blue-900/20 rounded-lg border border-blue-500/20">
          <p className="text-[10px] text-blue-300 leading-relaxed">
            <strong>Usage:</strong> Add <code className="text-blue-400">...require('./tailwind.theme-extension')</code> to
            your <code className="text-blue-400">tailwind.config.js</code> extend block.
            Colors like <code className="text-blue-400">bg-primary</code>, <code className="text-blue-400">text-premium-dark</code> will
            be available as utilities.
          </p>
        </div>
      </div>
    </EditorSection>
  );
}
