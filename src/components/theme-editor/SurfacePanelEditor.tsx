import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import ColorPickerField from './ColorPickerField';
import SliderField from './SliderField';
import EditorSection from './EditorSection';
import { Layers, GlassWater } from 'lucide-react';

export default function SurfacePanelEditor() {
  const { theme, updateTheme } = useThemeConfig();

  return (
    <>
      <EditorSection title="Surface Layers" icon={<Layers className="w-4 h-4" />}>
        <div className="space-y-4 pt-3">
          <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">Base Layer</h4>
          <ColorPickerField
            label="Base Color"
            value={theme.surfaces.baseLayer.color}
            onChange={(c) =>
              updateTheme((p) => ({
                ...p,
                surfaces: { ...p.surfaces, baseLayer: { ...p.surfaces.baseLayer, color: c } },
              }))
            }
          />
          <SliderField
            label="Opacity"
            value={theme.surfaces.baseLayer.opacity}
            onChange={(v) =>
              updateTheme((p) => ({
                ...p,
                surfaces: { ...p.surfaces, baseLayer: { ...p.surfaces.baseLayer, opacity: v } },
              }))
            }
            min={0}
            max={1}
            step={0.01}
          />

          <div className="border-t border-gray-700/30 pt-4">
            <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">
              Elevated Panel
            </h4>
          </div>
          <ColorPickerField
            label="Panel Color"
            value={theme.surfaces.elevatedPanel.color}
            onChange={(c) =>
              updateTheme((p) => ({
                ...p,
                surfaces: {
                  ...p.surfaces,
                  elevatedPanel: { ...p.surfaces.elevatedPanel, color: c },
                },
              }))
            }
          />
          <SliderField
            label="Opacity"
            value={theme.surfaces.elevatedPanel.opacity}
            onChange={(v) =>
              updateTheme((p) => ({
                ...p,
                surfaces: {
                  ...p.surfaces,
                  elevatedPanel: { ...p.surfaces.elevatedPanel, opacity: v },
                },
              }))
            }
            min={0}
            max={1}
            step={0.01}
          />
          <SliderField
            label="Blur"
            value={theme.surfaces.elevatedPanel.blur}
            onChange={(v) =>
              updateTheme((p) => ({
                ...p,
                surfaces: {
                  ...p.surfaces,
                  elevatedPanel: { ...p.surfaces.elevatedPanel, blur: v },
                },
              }))
            }
            min={0}
            max={40}
            unit="px"
          />
          <SliderField
            label="Elevation"
            value={theme.surfaces.elevatedPanel.elevation}
            onChange={(v) =>
              updateTheme((p) => ({
                ...p,
                surfaces: {
                  ...p.surfaces,
                  elevatedPanel: { ...p.surfaces.elevatedPanel, elevation: v },
                },
              }))
            }
            min={0}
            max={5}
          />
        </div>
      </EditorSection>

      <EditorSection title="Glassmorphism" icon={<GlassWater className="w-4 h-4" />}>
        <div className="space-y-4 pt-3">
          <ColorPickerField
            label="Glass Color"
            value={theme.surfaces.glassmorphism.color}
            onChange={(c) =>
              updateTheme((p) => ({
                ...p,
                surfaces: {
                  ...p.surfaces,
                  glassmorphism: { ...p.surfaces.glassmorphism, color: c },
                },
              }))
            }
          />
          <SliderField
            label="Opacity"
            value={theme.surfaces.glassmorphism.opacity}
            onChange={(v) =>
              updateTheme((p) => ({
                ...p,
                surfaces: {
                  ...p.surfaces,
                  glassmorphism: { ...p.surfaces.glassmorphism, opacity: v },
                },
              }))
            }
            min={0}
            max={1}
            step={0.01}
          />
          <SliderField
            label="Blur"
            value={theme.surfaces.glassmorphism.blur}
            onChange={(v) =>
              updateTheme((p) => ({
                ...p,
                surfaces: {
                  ...p.surfaces,
                  glassmorphism: { ...p.surfaces.glassmorphism, blur: v },
                },
              }))
            }
            min={0}
            max={60}
            unit="px"
          />
          <SliderField
            label="Border Opacity"
            value={theme.surfaces.glassmorphism.borderOpacity}
            onChange={(v) =>
              updateTheme((p) => ({
                ...p,
                surfaces: {
                  ...p.surfaces,
                  glassmorphism: { ...p.surfaces.glassmorphism, borderOpacity: v },
                },
              }))
            }
            min={0}
            max={1}
            step={0.01}
          />
          <SliderField
            label="Saturation"
            value={theme.surfaces.glassmorphism.saturation}
            onChange={(v) =>
              updateTheme((p) => ({
                ...p,
                surfaces: {
                  ...p.surfaces,
                  glassmorphism: { ...p.surfaces.glassmorphism, saturation: v },
                },
              }))
            }
            min={0.5}
            max={2}
            step={0.1}
          />
        </div>
      </EditorSection>
    </>
  );
}
