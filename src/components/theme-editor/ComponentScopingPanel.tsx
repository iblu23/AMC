import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import ColorPickerField from './ColorPickerField';
import SliderField from './SliderField';
import EditorSection from './EditorSection';
import { Navigation, PanelBottom, Sidebar, CreditCard } from 'lucide-react';

export default function ComponentScopingPanel() {
  const { theme, updateTheme } = useThemeConfig();
  const comp = theme.components;

  return (
    <>
      <EditorSection title="Navbar" icon={<Navigation className="w-4 h-4" />}>
        <div className="space-y-4 pt-3">
          <ColorPickerField
            label="Background"
            value={comp.navbar.background}
            onChange={(c) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  navbar: { ...p.components.navbar, background: c },
                },
              }))
            }
          />
          <SliderField
            label="Background Opacity"
            value={comp.navbar.backgroundOpacity}
            onChange={(v) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  navbar: { ...p.components.navbar, backgroundOpacity: v },
                },
              }))
            }
            min={0}
            max={1}
            step={0.01}
          />
          <SliderField
            label="Backdrop Blur"
            value={comp.navbar.blur}
            onChange={(v) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  navbar: { ...p.components.navbar, blur: v },
                },
              }))
            }
            min={0}
            max={40}
            unit="px"
          />
          <ColorPickerField
            label="Text Color"
            value={comp.navbar.text}
            onChange={(c) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  navbar: { ...p.components.navbar, text: c },
                },
              }))
            }
            contrastAgainst={comp.navbar.background}
          />
          <ColorPickerField
            label="Border Color"
            value={comp.navbar.borderColor}
            onChange={(c) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  navbar: { ...p.components.navbar, borderColor: c },
                },
              }))
            }
          />
          <label className="flex items-center gap-2 text-xs text-gray-400">
            <input
              type="checkbox"
              checked={comp.navbar.borderGlow}
              onChange={(e) =>
                updateTheme((p) => ({
                  ...p,
                  components: {
                    ...p.components,
                    navbar: { ...p.components.navbar, borderGlow: e.target.checked },
                  },
                }))
              }
              className="rounded border-gray-600 bg-gray-800 text-blue-500"
            />
            Border Glow
          </label>
          {comp.navbar.borderGlow && (
            <ColorPickerField
              label="Glow Color"
              value={comp.navbar.borderGlowColor}
              onChange={(c) =>
                updateTheme((p) => ({
                  ...p,
                  components: {
                    ...p.components,
                    navbar: { ...p.components.navbar, borderGlowColor: c },
                  },
                }))
              }
            />
          )}
        </div>
      </EditorSection>

      <EditorSection title="Footer" icon={<PanelBottom className="w-4 h-4" />}>
        <div className="space-y-4 pt-3">
          <ColorPickerField
            label="Background"
            value={comp.footer.background}
            onChange={(c) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  footer: { ...p.components.footer, background: c },
                },
              }))
            }
          />
          <SliderField
            label="Background Opacity"
            value={comp.footer.backgroundOpacity}
            onChange={(v) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  footer: { ...p.components.footer, backgroundOpacity: v },
                },
              }))
            }
            min={0}
            max={1}
            step={0.01}
          />
          <ColorPickerField
            label="Text Color"
            value={comp.footer.text}
            onChange={(c) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  footer: { ...p.components.footer, text: c },
                },
              }))
            }
            contrastAgainst={comp.footer.background}
          />
          <ColorPickerField
            label="Border Color"
            value={comp.footer.borderColor}
            onChange={(c) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  footer: { ...p.components.footer, borderColor: c },
                },
              }))
            }
          />
        </div>
      </EditorSection>

      <EditorSection title="Sidebar" icon={<Sidebar className="w-4 h-4" />}>
        <div className="space-y-4 pt-3">
          <ColorPickerField
            label="Background"
            value={comp.sidebar.background}
            onChange={(c) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  sidebar: { ...p.components.sidebar, background: c },
                },
              }))
            }
          />
          <SliderField
            label="Background Opacity"
            value={comp.sidebar.backgroundOpacity}
            onChange={(v) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  sidebar: { ...p.components.sidebar, backgroundOpacity: v },
                },
              }))
            }
            min={0}
            max={1}
            step={0.01}
          />
          <ColorPickerField
            label="Text Color"
            value={comp.sidebar.text}
            onChange={(c) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  sidebar: { ...p.components.sidebar, text: c },
                },
              }))
            }
            contrastAgainst={comp.sidebar.background}
          />
          <ColorPickerField
            label="Active Item"
            value={comp.sidebar.activeItem}
            onChange={(c) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  sidebar: { ...p.components.sidebar, activeItem: c },
                },
              }))
            }
          />
        </div>
      </EditorSection>

      <EditorSection title="Cards" icon={<CreditCard className="w-4 h-4" />}>
        <div className="space-y-4 pt-3">
          <ColorPickerField
            label="Background"
            value={comp.cards.background}
            onChange={(c) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  cards: { ...p.components.cards, background: c },
                },
              }))
            }
          />
          <SliderField
            label="Background Opacity"
            value={comp.cards.backgroundOpacity}
            onChange={(v) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  cards: { ...p.components.cards, backgroundOpacity: v },
                },
              }))
            }
            min={0}
            max={1}
            step={0.01}
          />
          <ColorPickerField
            label="Text Color"
            value={comp.cards.text}
            onChange={(c) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  cards: { ...p.components.cards, text: c },
                },
              }))
            }
            contrastAgainst={comp.cards.background}
          />
          <ColorPickerField
            label="Border Color"
            value={comp.cards.borderColor}
            onChange={(c) =>
              updateTheme((p) => ({
                ...p,
                components: {
                  ...p.components,
                  cards: { ...p.components.cards, borderColor: c },
                },
              }))
            }
          />
          <label className="flex items-center gap-2 text-xs text-gray-400">
            <input
              type="checkbox"
              checked={comp.cards.borderGlow}
              onChange={(e) =>
                updateTheme((p) => ({
                  ...p,
                  components: {
                    ...p.components,
                    cards: { ...p.components.cards, borderGlow: e.target.checked },
                  },
                }))
              }
              className="rounded border-gray-600 bg-gray-800 text-blue-500"
            />
            Border Glow
          </label>
          {comp.cards.borderGlow && (
            <ColorPickerField
              label="Glow Color"
              value={comp.cards.borderGlowColor}
              onChange={(c) =>
                updateTheme((p) => ({
                  ...p,
                  components: {
                    ...p.components,
                    cards: { ...p.components.cards, borderGlowColor: c },
                  },
                }))
              }
            />
          )}
          <div className="border-t border-gray-700/30 pt-4">
            <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-3">
              Barrier Shadow
            </h4>
            <label className="flex items-center gap-2 text-xs text-gray-400 mb-3">
              <input
                type="checkbox"
                checked={comp.cards.barrierShadow.enabled}
                onChange={(e) =>
                  updateTheme((p) => ({
                    ...p,
                    components: {
                      ...p.components,
                      cards: {
                        ...p.components.cards,
                        barrierShadow: {
                          ...p.components.cards.barrierShadow,
                          enabled: e.target.checked,
                        },
                      },
                    },
                  }))
                }
                className="rounded border-gray-600 bg-gray-800 text-blue-500"
              />
              Enable Barrier Shadow
            </label>
            {comp.cards.barrierShadow.enabled && (
              <div className="space-y-3">
                <ColorPickerField
                  label="Shadow Color"
                  value={comp.cards.barrierShadow.color}
                  onChange={(c) =>
                    updateTheme((p) => ({
                      ...p,
                      components: {
                        ...p.components,
                        cards: {
                          ...p.components.cards,
                          barrierShadow: { ...p.components.cards.barrierShadow, color: c },
                        },
                      },
                    }))
                  }
                />
                <SliderField
                  label="Spread"
                  value={comp.cards.barrierShadow.spread}
                  onChange={(v) =>
                    updateTheme((p) => ({
                      ...p,
                      components: {
                        ...p.components,
                        cards: {
                          ...p.components.cards,
                          barrierShadow: { ...p.components.cards.barrierShadow, spread: v },
                        },
                      },
                    }))
                  }
                  min={0}
                  max={20}
                  unit="px"
                />
                <SliderField
                  label="Blur"
                  value={comp.cards.barrierShadow.blur}
                  onChange={(v) =>
                    updateTheme((p) => ({
                      ...p,
                      components: {
                        ...p.components,
                        cards: {
                          ...p.components.cards,
                          barrierShadow: { ...p.components.cards.barrierShadow, blur: v },
                        },
                      },
                    }))
                  }
                  min={0}
                  max={60}
                  unit="px"
                />
              </div>
            )}
          </div>
        </div>
      </EditorSection>
    </>
  );
}
