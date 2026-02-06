import { useVisualStylesStore } from '@/stores/visualStylesStore';
import { Sparkles, MousePointer2, Zap, Play } from 'lucide-react';
import EditorSection from './EditorSection';
import SliderField from './SliderField';
import ColorPickerField from './ColorPickerField';
import type { HSLColor } from '@/types/theme';

export default function AnimationSuitePanel() {
  const { animation, setAnimation } = useVisualStylesStore();

  const updateScrollReveal = (updates: Partial<typeof animation.scrollReveal>) => {
    setAnimation({ scrollReveal: { ...animation.scrollReveal, ...updates } });
  };

  const updateHoverStates = (updates: Partial<typeof animation.hoverStates>) => {
    setAnimation({ hoverStates: { ...animation.hoverStates, ...updates } });
  };

  const updateMedicalCursor = (updates: Partial<typeof animation.medicalCursor>) => {
    setAnimation({ medicalCursor: { ...animation.medicalCursor, ...updates } });
  };

  return (
    <div className="space-y-4">
      {/* Scroll-Triggered Reveals */}
      <EditorSection title="Expensive Motion Profile" icon={<Zap className="w-4 h-4" />}>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">Scroll-Triggered Reveals</span>
            <button
              onClick={() => updateScrollReveal({ enabled: !animation.scrollReveal.enabled })}
              className={`w-10 h-5 rounded-full transition-colors ${
                animation.scrollReveal.enabled ? 'bg-blue-600' : 'bg-gray-700'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  animation.scrollReveal.enabled ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {animation.scrollReveal.enabled && (
            <>
              <SliderField
                label={`Y Offset (${animation.scrollReveal.yOffset}px → 0)`}
                value={animation.scrollReveal.yOffset}
                onChange={(v) => updateScrollReveal({ yOffset: v })}
                min={10}
                max={60}
                step={5}
              />
              <SliderField
                label={`Duration (${animation.scrollReveal.duration}s)`}
                value={animation.scrollReveal.duration}
                onChange={(v) => updateScrollReveal({ duration: v })}
                min={0.2}
                max={1.5}
                step={0.05}
              />
              <SliderField
                label={`Spring Stiffness (${animation.scrollReveal.stiffness})`}
                value={animation.scrollReveal.stiffness}
                onChange={(v) => updateScrollReveal({ stiffness: v })}
                min={50}
                max={300}
                step={10}
              />
              <SliderField
                label={`Spring Damping (${animation.scrollReveal.damping})`}
                value={animation.scrollReveal.damping}
                onChange={(v) => updateScrollReveal({ damping: v })}
                min={5}
                max={40}
                step={1}
              />

              {/* Motion Preview */}
              <div className="mt-3 p-4 rounded-xl bg-gradient-to-br from-gray-800/50 to-gray-900/50 border border-gray-700/50">
                <p className="text-[10px] text-gray-500 mb-2">Motion Preview (Framer Motion)</p>
                <pre className="text-[10px] text-gray-400 font-mono whitespace-pre-wrap">
{`initial={{ opacity: 0, y: ${animation.scrollReveal.yOffset} }}
animate={{ opacity: 1, y: 0 }}
transition={{
  type: "spring",
  stiffness: ${animation.scrollReveal.stiffness},
  damping: ${animation.scrollReveal.damping},
  duration: ${animation.scrollReveal.duration}
}}`}
                </pre>
              </div>
            </>
          )}
        </div>
      </EditorSection>

      {/* Hover State Engine */}
      <EditorSection title="Hover State Engine" icon={<Sparkles className="w-4 h-4" />}>
        <div className="space-y-3">
          <p className="text-[10px] text-gray-500">
            Cards transition from medical white to warm beige with primary glow.
          </p>

          {/* Card BG From */}
          <ColorPickerField
            label="Card Background (Default)"
            value={animation.hoverStates.cardBgFrom}
            onChange={(color: HSLColor) => updateHoverStates({ cardBgFrom: color })}
          />

          {/* Card BG To */}
          <ColorPickerField
            label="Card Background (Hover)"
            value={animation.hoverStates.cardBgTo}
            onChange={(color: HSLColor) => updateHoverStates({ cardBgTo: color })}
          />

          {/* Glow Color */}
          <ColorPickerField
            label="Glow Color"
            value={animation.hoverStates.glowColor}
            onChange={(color: HSLColor) => updateHoverStates({ glowColor: color })}
          />

          <SliderField
            label={`Glow Spread (${animation.hoverStates.glowSpread}px)`}
            value={animation.hoverStates.glowSpread}
            onChange={(v) => updateHoverStates({ glowSpread: v })}
            min={5}
            max={50}
            step={5}
          />

          <SliderField
            label={`Transition Duration (${animation.hoverStates.transitionDuration}s)`}
            value={animation.hoverStates.transitionDuration}
            onChange={(v) => updateHoverStates({ transitionDuration: v })}
            min={0.1}
            max={0.8}
            step={0.05}
          />

          {/* Hover Preview */}
          <div className="mt-3">
            <p className="text-[10px] text-gray-500 mb-2">Hover Preview</p>
            <div className="flex gap-3">
              <div
                className="flex-1 p-4 rounded-xl border transition-all duration-300 cursor-pointer group"
                style={{
                  background: `hsl(${animation.hoverStates.cardBgFrom.h}, ${animation.hoverStates.cardBgFrom.s}%, ${animation.hoverStates.cardBgFrom.l}%)`,
                  borderColor: `hsla(${animation.hoverStates.cardBgTo.h}, ${animation.hoverStates.cardBgTo.s}%, ${animation.hoverStates.cardBgTo.l}%, 0.3)`,
                }}
              >
                <p className="text-[10px] text-gray-700 font-medium">Default</p>
              </div>
              <div
                className="flex-1 p-4 rounded-xl border transition-all"
                style={{
                  background: `hsl(${animation.hoverStates.cardBgTo.h}, ${animation.hoverStates.cardBgTo.s}%, ${animation.hoverStates.cardBgTo.l}%)`,
                  borderColor: `hsla(${animation.hoverStates.glowColor.h}, ${animation.hoverStates.glowColor.s}%, ${animation.hoverStates.glowColor.l}%, 0.5)`,
                  boxShadow: `0 0 ${animation.hoverStates.glowSpread}px hsla(${animation.hoverStates.glowColor.h}, ${animation.hoverStates.glowColor.s}%, ${animation.hoverStates.glowColor.l}%, 0.4)`,
                }}
              >
                <p className="text-[10px] text-white font-medium">Hover</p>
              </div>
            </div>
          </div>
        </div>
      </EditorSection>

      {/* Medical Cursor */}
      <EditorSection title="Medical Cursor" icon={<MousePointer2 className="w-4 h-4" />}>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">Custom SVG Cursor</span>
            <button
              onClick={() => updateMedicalCursor({ enabled: !animation.medicalCursor.enabled })}
              className={`w-10 h-5 rounded-full transition-colors ${
                animation.medicalCursor.enabled ? 'bg-purple-600' : 'bg-gray-700'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  animation.medicalCursor.enabled ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {animation.medicalCursor.enabled && (
            <>
              <p className="text-[10px] text-gray-500">
                A soft, translucent purple ring that expands and blurs on interactive elements.
              </p>

              <ColorPickerField
                label="Cursor Color"
                value={animation.medicalCursor.color}
                onChange={(color: HSLColor) => updateMedicalCursor({ color })}
              />

              <SliderField
                label={`Base Size (${animation.medicalCursor.size}px)`}
                value={animation.medicalCursor.size}
                onChange={(v) => updateMedicalCursor({ size: v })}
                min={16}
                max={48}
                step={2}
              />

              <SliderField
                label={`Expand Scale (${animation.medicalCursor.expandScale}x)`}
                value={animation.medicalCursor.expandScale}
                onChange={(v) => updateMedicalCursor({ expandScale: v })}
                min={1.1}
                max={2.5}
                step={0.1}
              />

              <SliderField
                label={`Blur on Hover (${animation.medicalCursor.blurOnHover}px)`}
                value={animation.medicalCursor.blurOnHover}
                onChange={(v) => updateMedicalCursor({ blurOnHover: v })}
                min={0}
                max={12}
                step={1}
              />

              {/* Cursor Preview */}
              <div className="mt-3 p-6 rounded-xl bg-gray-800/50 border border-gray-700/50 flex items-center justify-center gap-8">
                <div className="text-center">
                  <div
                    className="mx-auto rounded-full border-2"
                    style={{
                      width: animation.medicalCursor.size,
                      height: animation.medicalCursor.size,
                      borderColor: `hsla(${animation.medicalCursor.color.h}, ${animation.medicalCursor.color.s}%, ${animation.medicalCursor.color.l}%, ${animation.medicalCursor.color.a || 0.5})`,
                      background: `hsla(${animation.medicalCursor.color.h}, ${animation.medicalCursor.color.s}%, ${animation.medicalCursor.color.l}%, 0.1)`,
                    }}
                  />
                  <p className="text-[10px] text-gray-500 mt-2">Default</p>
                </div>
                <div className="text-center">
                  <div
                    className="mx-auto rounded-full border-2 transition-all"
                    style={{
                      width: animation.medicalCursor.size * animation.medicalCursor.expandScale,
                      height: animation.medicalCursor.size * animation.medicalCursor.expandScale,
                      borderColor: `hsla(${animation.medicalCursor.color.h}, ${animation.medicalCursor.color.s}%, ${animation.medicalCursor.color.l}%, ${(animation.medicalCursor.color.a || 0.5) * 0.7})`,
                      background: `hsla(${animation.medicalCursor.color.h}, ${animation.medicalCursor.color.s}%, ${animation.medicalCursor.color.l}%, 0.15)`,
                      filter: `blur(${animation.medicalCursor.blurOnHover}px)`,
                    }}
                  />
                  <p className="text-[10px] text-gray-500 mt-2">Hover</p>
                </div>
              </div>
            </>
          )}
        </div>
      </EditorSection>

      {/* CSS Output */}
      <EditorSection title="Generated CSS" icon={<Play className="w-4 h-4" />}>
        <div className="p-3 rounded-lg bg-gray-900 border border-gray-700/50">
          <pre className="text-[10px] text-gray-400 font-mono whitespace-pre-wrap overflow-x-auto">
{`.card-hover {
  background: hsl(${animation.hoverStates.cardBgFrom.h}, ${animation.hoverStates.cardBgFrom.s}%, ${animation.hoverStates.cardBgFrom.l}%);
  transition: all ${animation.hoverStates.transitionDuration}s ease-out;
}

.card-hover:hover {
  background: hsl(${animation.hoverStates.cardBgTo.h}, ${animation.hoverStates.cardBgTo.s}%, ${animation.hoverStates.cardBgTo.l}%);
  box-shadow: 0 0 ${animation.hoverStates.glowSpread}px hsla(${animation.hoverStates.glowColor.h}, ${animation.hoverStates.glowColor.s}%, ${animation.hoverStates.glowColor.l}%, 0.4);
}

${animation.medicalCursor.enabled ? `.medical-cursor {
  width: ${animation.medicalCursor.size}px;
  height: ${animation.medicalCursor.size}px;
  border: 2px solid hsla(${animation.medicalCursor.color.h}, ${animation.medicalCursor.color.s}%, ${animation.medicalCursor.color.l}%, ${animation.medicalCursor.color.a || 0.5});
  border-radius: 50%;
  pointer-events: none;
  transition: transform 0.2s, filter 0.2s;
}

.medical-cursor.hover {
  transform: scale(${animation.medicalCursor.expandScale});
  filter: blur(${animation.medicalCursor.blurOnHover}px);
}` : ''}`}
          </pre>
        </div>
      </EditorSection>
    </div>
  );
}
