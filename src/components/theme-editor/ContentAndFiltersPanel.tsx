import { useVisualStylesStore } from '@/stores/visualStylesStore';
import { MessageSquare, Image } from 'lucide-react';
import EditorSection from './EditorSection';
import SliderField from './SliderField';

export default function ContentAndFiltersPanel() {
  const { 
    toneOfVoice, 
    toneDictionary,
    photoFilter, 
    setToneOfVoice, 
    setPhotoFilter 
  } = useVisualStylesStore();

  return (
    <div className="space-y-4">
      {/* Tone of Voice Switcher */}
      <EditorSection title="Tone-of-Voice Switcher" icon={<MessageSquare className="w-4 h-4" />}>
        <div className="space-y-3">
          <p className="text-[10px] text-gray-500">
            Map site-wide strings between Clinical/Formal and Warm/Holistic tones.
          </p>

          <div className="flex gap-2">
            <button
              onClick={() => setToneOfVoice('clinical')}
              className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                toneOfVoice === 'clinical'
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }`}
            >
              🏥 Clinical/Formal
            </button>
            <button
              onClick={() => setToneOfVoice('warm')}
              className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                toneOfVoice === 'warm'
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
              }`}
            >
              💜 Warm/Holistic
            </button>
          </div>

          {/* Dictionary Preview */}
          <div className="mt-3 p-3 rounded-xl bg-gray-800/50 border border-gray-700/50">
            <p className="text-[10px] text-gray-500 mb-2 uppercase tracking-wider">String Mappings</p>
            <div className="space-y-1.5 max-h-48 overflow-y-auto scrollbar-thin">
              {Object.entries(toneDictionary[toneOfVoice]).map(([key, value]) => (
                <div key={key} className="flex items-center gap-2 text-[10px]">
                  <span className="text-gray-500 font-mono w-24 truncate">{key}</span>
                  <span className="text-gray-600">→</span>
                  <span className="text-gray-300 flex-1">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Example Usage */}
          <div className="mt-2 p-3 rounded-lg bg-gradient-to-br from-gray-800/30 to-gray-900/30 border border-gray-700/30">
            <p className="text-[10px] text-gray-500 mb-1">Example Usage</p>
            <pre className="text-[10px] text-gray-400 font-mono">
{`import { useToneOfVoice } from '@/stores/visualStylesStore';

const { toneOfVoice } = useToneOfVoice();
const strings = toneDictionary[toneOfVoice];

// Use: strings.welcome, strings.book, etc.`}
            </pre>
          </div>
        </div>
      </EditorSection>

      {/* Luxury Photo Filter */}
      <EditorSection title="Luxury Photo Filter" icon={<Image className="w-4 h-4" />}>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">Enable Photo Filter</span>
            <button
              onClick={() => setPhotoFilter({ enabled: !photoFilter.enabled })}
              className={`w-10 h-5 rounded-full transition-colors ${
                photoFilter.enabled ? 'bg-amber-600' : 'bg-gray-700'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  photoFilter.enabled ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          <p className="text-[10px] text-gray-500">
            Apply a high-key filter to all images for Warm Beige/Purple brand consistency.
          </p>

          {photoFilter.enabled && (
            <>
              <SliderField
                label={`Brightness (${photoFilter.brightness.toFixed(2)})`}
                value={photoFilter.brightness}
                onChange={(v) => setPhotoFilter({ brightness: v })}
                min={0.9}
                max={1.2}
                step={0.01}
              />
              <SliderField
                label={`Saturation (${photoFilter.saturation.toFixed(2)})`}
                value={photoFilter.saturation}
                onChange={(v) => setPhotoFilter({ saturation: v })}
                min={0.5}
                max={1.2}
                step={0.01}
              />
              <SliderField
                label={`Sepia (${photoFilter.sepia.toFixed(2)})`}
                value={photoFilter.sepia}
                onChange={(v) => setPhotoFilter({ sepia: v })}
                min={0}
                max={0.4}
                step={0.01}
              />
              <SliderField
                label={`Contrast (${photoFilter.contrast.toFixed(2)})`}
                value={photoFilter.contrast}
                onChange={(v) => setPhotoFilter({ contrast: v })}
                min={0.9}
                max={1.2}
                step={0.01}
              />

              {/* Filter Preview */}
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="relative rounded-xl overflow-hidden border border-gray-700/50">
                  <img
                    src="/images/brand/placeholder-medical.jpg"
                    alt="Original"
                    className="w-full h-24 object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60"><rect fill="%23374151" width="100" height="60"/><text x="50" y="35" text-anchor="middle" fill="%239CA3AF" font-size="8">Original</text></svg>';
                    }}
                  />
                  <span className="absolute bottom-1 left-1 px-1.5 py-0.5 text-[8px] bg-black/60 text-white rounded">
                    Original
                  </span>
                </div>
                <div className="relative rounded-xl overflow-hidden border border-gray-700/50">
                  <img
                    src="/images/brand/placeholder-medical.jpg"
                    alt="Filtered"
                    className="w-full h-24 object-cover"
                    style={{
                      filter: `brightness(${photoFilter.brightness}) saturate(${photoFilter.saturation}) sepia(${photoFilter.sepia}) contrast(${photoFilter.contrast})`,
                    }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60"><rect fill="%23374151" width="100" height="60"/><text x="50" y="35" text-anchor="middle" fill="%239CA3AF" font-size="8">Filtered</text></svg>';
                    }}
                  />
                  <span className="absolute bottom-1 left-1 px-1.5 py-0.5 text-[8px] bg-black/60 text-white rounded">
                    Filtered
                  </span>
                </div>
              </div>

              {/* CSS Output */}
              <div className="mt-3 p-3 rounded-lg bg-gray-900 border border-gray-700/50">
                <p className="text-[10px] text-gray-500 mb-1.5">CSS/Canvas Overlay</p>
                <pre className="text-[10px] text-amber-400/80 font-mono">
{`img.luxury-filter {
  filter: brightness(${photoFilter.brightness}) 
          saturate(${photoFilter.saturation}) 
          sepia(${photoFilter.sepia}) 
          contrast(${photoFilter.contrast});
}`}
                </pre>
              </div>

              {/* Quick Presets */}
              <div className="mt-2">
                <p className="text-[10px] text-gray-500 mb-1.5">Quick Presets</p>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => setPhotoFilter({ brightness: 1.05, saturation: 0.9, sepia: 0.1, contrast: 1.02 })}
                    className="px-2 py-1 text-[10px] bg-gray-800 hover:bg-gray-700 rounded text-gray-400"
                  >
                    Warm Beige
                  </button>
                  <button
                    onClick={() => setPhotoFilter({ brightness: 1.0, saturation: 0.85, sepia: 0.05, contrast: 1.05 })}
                    className="px-2 py-1 text-[10px] bg-gray-800 hover:bg-gray-700 rounded text-gray-400"
                  >
                    Clinical
                  </button>
                  <button
                    onClick={() => setPhotoFilter({ brightness: 1.1, saturation: 0.95, sepia: 0.15, contrast: 1.0 })}
                    className="px-2 py-1 text-[10px] bg-gray-800 hover:bg-gray-700 rounded text-gray-400"
                  >
                    Soft Glow
                  </button>
                  <button
                    onClick={() => setPhotoFilter({ brightness: 1.0, saturation: 1.0, sepia: 0, contrast: 1.0 })}
                    className="px-2 py-1 text-[10px] bg-gray-800 hover:bg-gray-700 rounded text-gray-400"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </EditorSection>
    </div>
  );
}
