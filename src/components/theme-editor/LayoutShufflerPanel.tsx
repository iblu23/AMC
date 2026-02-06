import { useState } from 'react';
import { useVisualStylesStore, type SectionType, type LayoutSection } from '@/stores/visualStylesStore';
import { 
  GripVertical, 
  Plus, 
  Trash2, 
  Eye, 
  EyeOff, 
  Layers, 
  Settings2,
  ChevronDown,
  ChevronRight,
  Shield,
} from 'lucide-react';
import EditorSection from './EditorSection';
import SliderField from './SliderField';

const SECTION_TYPES: { type: SectionType; label: string; icon: string }[] = [
  { type: 'MedicalHero', label: 'Medical Hero', icon: '🏥' },
  { type: 'DoctorCarousel', label: 'Doctor Carousel', icon: '👨‍⚕️' },
  { type: 'BookingGrid', label: 'Booking Grid', icon: '📅' },
  { type: 'ServiceCards', label: 'Service Cards', icon: '💎' },
  { type: 'TestimonialSlider', label: 'Testimonials', icon: '💬' },
  { type: 'ProcedureShowcase', label: 'Procedures', icon: '✨' },
  { type: 'ContactForm', label: 'Contact Form', icon: '📧' },
  { type: 'GalleryMosaic', label: 'Gallery Mosaic', icon: '🖼️' },
];

const PADDING_OPTIONS = [
  { value: 'compact', label: 'Compact', px: '32px' },
  { value: 'normal', label: 'Normal', px: '64px' },
  { value: 'spacious', label: 'Spacious', px: '96px' },
];

const MAX_WIDTH_OPTIONS = [
  { value: 'narrow', label: 'Narrow', width: '768px' },
  { value: 'medium', label: 'Medium', width: '1024px' },
  { value: 'wide', label: 'Wide', width: '1280px' },
  { value: 'full', label: 'Full', width: '100%' },
];

const ANIMATION_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'fade', label: 'Fade In' },
  { value: 'lift', label: 'Lift (Y: 20→0)' },
  { value: 'scale', label: 'Scale Up' },
];

export default function LayoutShufflerPanel() {
  const {
    sections,
    sectionPadding,
    columnGap,
    nestingGuard,
    addSection,
    removeSection,
    updateSection,
    reorderSections,
    setSectionPadding,
    setColumnGap,
    setNestingGuard,
  } = useVisualStylesStore();

  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const toggleExpanded = (id: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== index) {
      reorderSections(draggedIndex, index);
      setDraggedIndex(index);
    }
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleAddSection = (type: SectionType) => {
    const newSection: LayoutSection = {
      id: `${type.toLowerCase()}-${Date.now()}`,
      type,
      order: sections.length,
      enabled: true,
      settings: {
        padding: 'normal',
        glow: false,
        glowIntensity: 0.4,
        columnGap: 24,
        rowGap: 24,
        maxWidth: 'wide',
        animation: 'fade',
      },
    };
    addSection(newSection);
  };

  return (
    <div className="space-y-4">
      {/* Global Layout Controls */}
      <EditorSection title="Global Layout Controls" icon={<Settings2 className="w-4 h-4" />}>
        <div className="space-y-3">
          <SliderField
            label={`Section Padding (${sectionPadding}px)`}
            value={sectionPadding}
            onChange={setSectionPadding}
            min={16}
            max={128}
            step={8}
          />
          <SliderField
            label={`Column Gap (${columnGap}px)`}
            value={columnGap}
            onChange={setColumnGap}
            min={8}
            max={64}
            step={4}
          />
        </div>
      </EditorSection>

      {/* Nesting Guard - Anti-Mud Logic */}
      <EditorSection title="Nesting Guard (Anti-Mud)" icon={<Shield className="w-4 h-4" />}>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">Enable Nesting Guard</span>
            <button
              onClick={() => setNestingGuard({ enabled: !nestingGuard.enabled })}
              className={`w-10 h-5 rounded-full transition-colors ${
                nestingGuard.enabled ? 'bg-blue-600' : 'bg-gray-700'
              }`}
            >
              <div
                className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  nestingGuard.enabled ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {nestingGuard.enabled && (
            <>
              <SliderField
                label={`Shadow Reduction (${Math.round(nestingGuard.shadowReduction * 100)}%)`}
                value={nestingGuard.shadowReduction}
                onChange={(v) => setNestingGuard({ shadowReduction: v })}
                min={0.2}
                max={0.9}
                step={0.05}
              />
              <SliderField
                label={`Border Opacity Increase (+${Math.round(nestingGuard.borderOpacityIncrease * 100)}%)`}
                value={nestingGuard.borderOpacityIncrease}
                onChange={(v) => setNestingGuard({ borderOpacityIncrease: v })}
                min={0.05}
                max={0.4}
                step={0.05}
              />
              <p className="text-[10px] text-gray-500 mt-1">
                When a Container is nested in an Elevated Panel, shadow is reduced by {Math.round(nestingGuard.shadowReduction * 100)}% and border opacity increases for visual clarity.
              </p>
            </>
          )}
        </div>
      </EditorSection>

      {/* Atomic Section Registry */}
      <EditorSection title="Atomic Section Registry" icon={<Layers className="w-4 h-4" />}>
        <div className="space-y-2">
          {/* Section List */}
          <div className="space-y-1">
            {sections
              .sort((a, b) => a.order - b.order)
              .map((section, index) => {
                const sectionMeta = SECTION_TYPES.find((t) => t.type === section.type);
                const isExpanded = expandedSections.has(section.id);

                return (
                  <div
                    key={section.id}
                    draggable
                    onDragStart={() => handleDragStart(index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragEnd={handleDragEnd}
                    className={`rounded-lg border transition-all ${
                      draggedIndex === index
                        ? 'bg-blue-900/30 border-blue-500'
                        : 'bg-gray-800/50 border-gray-700 hover:border-gray-600'
                    }`}
                  >
                    {/* Section Header */}
                    <div className="flex items-center gap-2 p-2">
                      <GripVertical className="w-4 h-4 text-gray-500 cursor-grab" />
                      <span className="text-sm">{sectionMeta?.icon}</span>
                      <span className="flex-1 text-xs text-gray-300 truncate">
                        {sectionMeta?.label || section.type}
                      </span>
                      
                      <button
                        onClick={() => updateSection(section.id, { enabled: !section.enabled })}
                        className="p-1 text-gray-500 hover:text-gray-300"
                        title={section.enabled ? 'Disable' : 'Enable'}
                      >
                        {section.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      
                      <button
                        onClick={() => toggleExpanded(section.id)}
                        className="p-1 text-gray-500 hover:text-gray-300"
                      >
                        {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                      </button>
                      
                      <button
                        onClick={() => removeSection(section.id)}
                        className="p-1 text-red-400/60 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Section Settings (Expanded) */}
                    {isExpanded && (
                      <div className="px-3 pb-3 pt-1 border-t border-gray-700/50 space-y-3">
                        {/* Padding */}
                        <div>
                          <label className="block text-[10px] text-gray-500 mb-1">Padding</label>
                          <div className="flex gap-1">
                            {PADDING_OPTIONS.map((opt) => (
                              <button
                                key={opt.value}
                                onClick={() =>
                                  updateSection(section.id, {
                                    settings: { ...section.settings, padding: opt.value as 'compact' | 'normal' | 'spacious' },
                                  })
                                }
                                className={`flex-1 px-2 py-1 text-[10px] rounded ${
                                  section.settings.padding === opt.value
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-gray-700 text-gray-400'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Max Width */}
                        <div>
                          <label className="block text-[10px] text-gray-500 mb-1">Max Width</label>
                          <div className="flex gap-1">
                            {MAX_WIDTH_OPTIONS.map((opt) => (
                              <button
                                key={opt.value}
                                onClick={() =>
                                  updateSection(section.id, {
                                    settings: { ...section.settings, maxWidth: opt.value as 'narrow' | 'medium' | 'wide' | 'full' },
                                  })
                                }
                                className={`flex-1 px-1.5 py-1 text-[10px] rounded ${
                                  section.settings.maxWidth === opt.value
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-gray-700 text-gray-400'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Animation */}
                        <div>
                          <label className="block text-[10px] text-gray-500 mb-1">Animation</label>
                          <select
                            value={section.settings.animation}
                            onChange={(e) =>
                              updateSection(section.id, {
                                settings: { ...section.settings, animation: e.target.value as 'none' | 'fade' | 'lift' | 'scale' },
                              })
                            }
                            className="w-full px-2 py-1 text-xs bg-gray-700 border border-gray-600 rounded text-gray-300"
                          >
                            {ANIMATION_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Glow Effect */}
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-gray-500">Glow Effect</span>
                          <button
                            onClick={() =>
                              updateSection(section.id, {
                                settings: { ...section.settings, glow: !section.settings.glow },
                              })
                            }
                            className={`w-8 h-4 rounded-full transition-colors ${
                              section.settings.glow ? 'bg-purple-600' : 'bg-gray-700'
                            }`}
                          >
                            <div
                              className={`w-3 h-3 rounded-full bg-white shadow transition-transform ${
                                section.settings.glow ? 'translate-x-4' : 'translate-x-0.5'
                              }`}
                            />
                          </button>
                        </div>

                        {section.settings.glow && (
                          <SliderField
                            label={`Glow Intensity (${section.settings.glowIntensity})`}
                            value={section.settings.glowIntensity}
                            onChange={(v) =>
                              updateSection(section.id, {
                                settings: { ...section.settings, glowIntensity: v },
                              })
                            }
                            min={0.1}
                            max={1}
                            step={0.05}
                          />
                        )}

                        {/* Gap Controls */}
                        <div className="grid grid-cols-2 gap-2">
                          <SliderField
                            label={`Col Gap (${section.settings.columnGap}px)`}
                            value={section.settings.columnGap}
                            onChange={(v) =>
                              updateSection(section.id, {
                                settings: { ...section.settings, columnGap: v },
                              })
                            }
                            min={8}
                            max={64}
                            step={4}
                          />
                          <SliderField
                            label={`Row Gap (${section.settings.rowGap}px)`}
                            value={section.settings.rowGap}
                            onChange={(v) =>
                              updateSection(section.id, {
                                settings: { ...section.settings, rowGap: v },
                              })
                            }
                            min={8}
                            max={64}
                            step={4}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>

          {/* Add Section */}
          <div className="pt-2 border-t border-gray-700/50">
            <label className="block text-[10px] text-gray-500 mb-1.5">Add Section</label>
            <div className="grid grid-cols-2 gap-1">
              {SECTION_TYPES.map((sectionType) => (
                <button
                  key={sectionType.type}
                  onClick={() => handleAddSection(sectionType.type)}
                  className="flex items-center gap-1.5 px-2 py-1.5 text-[10px] bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-400 hover:text-gray-200 transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>{sectionType.icon}</span>
                  <span className="truncate">{sectionType.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </EditorSection>
    </div>
  );
}
