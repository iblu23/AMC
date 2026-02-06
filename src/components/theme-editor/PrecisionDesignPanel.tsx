import { useState, useCallback } from 'react';
import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import { useThemeEditorStore } from '@/store/themeEditorStore';
import EditorSection from './EditorSection';
import PrecisionSlider from './precision/PrecisionSlider';
import OKLCHColorPicker from './precision/OKLCHColorPicker';
import MicroShadowStack from './precision/MicroShadowStack';
import GlassmorphismControls from './precision/GlassmorphismControls';
import LiveSpecHUD from './precision/LiveSpecHUD';
import BlueprintMinimap from './precision/BlueprintMinimap';
import { Zap, Palette, Layers, GlassWater, Eye, Map, Type, Link2, Shield } from 'lucide-react';
import {
  hslToOKLCH,
  oklchToHSL,
  applyGlobalTokenSync,
  enforceWCAGCompliance,
} from '@/utils/designTokenSync';

export default function PrecisionDesignPanel() {
  const { theme, updateTheme } = useThemeConfig();
  const { 
    showSpecHUD, 
    setShowSpecHUD, 
    showBlueprint, 
    setShowBlueprint,
    spacingTokens,
    setSpacingTokens,
    autoTokenSync,
    setAutoTokenSync,
    autoWCAG,
    setAutoWCAG,
    notifyBridgeUpdate,
  } = useThemeEditorStore();
  
  const [shadowLayers, setShadowLayers] = useState([
    {
      id: 'shadow-1',
      enabled: true,
      x: 0,
      y: 4,
      blur: 20,
      spread: -5,
      color: { l: 0, c: 0, h: 0, a: 0.15 },
      inset: false
    },
    {
      id: 'shadow-2',
      enabled: true,
      x: 0,
      y: 10,
      blur: 40,
      spread: -10,
      color: { l: 0, c: 0, h: 0, a: 0.1 },
      inset: false
    }
  ]);

  // Shadow layer changes trigger bridge update
  const handleShadowChange = useCallback((layers: typeof shadowLayers) => {
    setShadowLayers(layers);
    notifyBridgeUpdate();
  }, [notifyBridgeUpdate]);
  
  const [glassmorphismSettings, setGlassmorphismSettings] = useState({
    blur: 20,
    saturation: 1.2,
    brightness: 1.05,
    contrast: 1.1,
    hueRotate: 0,
    opacity: 0.85,
    borderOpacity: 0.3,
    borderColor: { l: 0.9, c: 0.02, h: 280, a: 1 },
    glowIntensity: 0.2,
    glowColor: { l: 0.9, c: 0.1, h: 280, a: 0.3 },
    noiseOpacity: 0.02,
    refractionIndex: 1.5
  });
  
  const [typographySettings, setTypographySettings] = useState({
    antialiasing: 'antialiased' as 'auto' | 'antialiased' | 'subpixel-antialiased',
    textRendering: 'optimizeLegibility' as 'auto' | 'optimizeSpeed' | 'optimizeLegibility' | 'geometricPrecision',
    kerning: 'normal' as 'auto' | 'normal' | 'none',
    fontSmoothing: true,
    ligatures: true,
    hinting: 'auto' as 'auto' | 'none' | 'normal' | 'full'
  });

  // Unified color change handler: applies global token sync + WCAG if enabled
  const handlePrimaryColorChange = useCallback((color: Parameters<typeof oklchToHSL>[0]) => {
    updateTheme(prev => {
      let next = { ...prev, colors: { ...prev.colors, primary: oklchToHSL(color) } };
      if (autoTokenSync) next = applyGlobalTokenSync(next);
      if (autoWCAG) next = enforceWCAGCompliance(next);
      return next;
    });
    notifyBridgeUpdate();
  }, [updateTheme, autoTokenSync, autoWCAG, notifyBridgeUpdate]);

  const handleSecondaryColorChange = useCallback((color: Parameters<typeof oklchToHSL>[0]) => {
    updateTheme(prev => {
      let next = { ...prev, colors: { ...prev.colors, secondary: oklchToHSL(color) } };
      if (autoWCAG) next = enforceWCAGCompliance(next);
      return next;
    });
    notifyBridgeUpdate();
  }, [updateTheme, autoWCAG, notifyBridgeUpdate]);

  const handleAccentColorChange = useCallback((color: Parameters<typeof oklchToHSL>[0]) => {
    updateTheme(prev => {
      let next = { ...prev, colors: { ...prev.colors, accent: oklchToHSL(color) } };
      if (autoWCAG) next = enforceWCAGCompliance(next);
      return next;
    });
    notifyBridgeUpdate();
  }, [updateTheme, autoWCAG, notifyBridgeUpdate]);
  
  return (
    <>
      {/* Floating HUD and Blueprint Components */}
      <LiveSpecHUD />
      <BlueprintMinimap />
      
      {/* Control Toggle Bar */}
      <div className="flex items-center gap-2 mb-3 p-2 bg-gradient-to-r from-blue-600/10 to-purple-600/10 rounded-lg border border-gray-700/50">
        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
          Precision Tools:
        </span>
        <button
          onClick={() => setShowSpecHUD(!showSpecHUD)}
          className={`flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded transition-colors ${
            showSpecHUD ? 'bg-blue-600/20 text-blue-400' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
          }`}
        >
          <Eye className="w-3 h-3" />
          Spec HUD
        </button>
        <button
          onClick={() => setShowBlueprint(!showBlueprint)}
          className={`flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded transition-colors ${
            showBlueprint ? 'bg-purple-600/20 text-purple-400' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
          }`}
        >
          <Map className="w-3 h-3" />
          Blueprint
        </button>
        <div className="flex-1" />
        <button
          onClick={() => setAutoTokenSync(!autoTokenSync)}
          className={`flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded transition-colors ${
            autoTokenSync ? 'bg-emerald-600/20 text-emerald-400' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
          }`}
          title="Auto-sync Primary → derived tokens (glow, premium bg, focus ring)"
        >
          <Link2 className="w-3 h-3" />
          Token Sync
        </button>
        <button
          onClick={() => setAutoWCAG(!autoWCAG)}
          className={`flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded transition-colors ${
            autoWCAG ? 'bg-amber-600/20 text-amber-400' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
          }`}
          title="Auto-enforce WCAG AA contrast on light backgrounds"
        >
          <Shield className="w-3 h-3" />
          WCAG
        </button>
      </div>
      
      <EditorSection title="OKLCH Color Engine" icon={<Palette className="w-4 h-4" />} defaultOpen>
        <div className="space-y-4 pt-3">
          <OKLCHColorPicker
            label="Primary Color (Medical Purple)"
            value={hslToOKLCH(theme.colors.primary)}
            onChange={handlePrimaryColorChange}
            contrastAgainst={hslToOKLCH(theme.colors.primaryForeground)}
            showAlpha
          />
          <OKLCHColorPicker
            label="Secondary Color (Luxury Beige)"
            value={hslToOKLCH(theme.colors.secondary)}
            onChange={handleSecondaryColorChange}
            contrastAgainst={hslToOKLCH(theme.colors.secondaryForeground)}
            showAlpha
          />
          <OKLCHColorPicker
            label="Accent Color"
            value={hslToOKLCH(theme.colors.accent)}
            onChange={handleAccentColorChange}
            contrastAgainst={hslToOKLCH(theme.colors.accentForeground)}
            showAlpha
          />
          {autoTokenSync && (
            <div className="p-2 bg-emerald-900/20 rounded-lg border border-emerald-500/20">
              <p className="text-[10px] text-emerald-400 leading-relaxed">
                <strong>Token Sync Active:</strong> Primary color changes auto-derive glowColor, premium background colors, focus ring, and border glow tokens.
              </p>
            </div>
          )}
        </div>
      </EditorSection>
      
      <EditorSection title="Micro-Shadow Stacking" icon={<Layers className="w-4 h-4" />}>
        <div className="pt-3">
          <MicroShadowStack
            label="Luxury Depth Layers"
            layers={shadowLayers}
            onChange={handleShadowChange}
            maxLayers={5}
          />
        </div>
      </EditorSection>
      
      <EditorSection title="Glass Morphism Engine" icon={<GlassWater className="w-4 h-4" />}>
        <div className="pt-3">
          <GlassmorphismControls
            settings={glassmorphismSettings}
            onChange={setGlassmorphismSettings}
          />
        </div>
      </EditorSection>
      
      <EditorSection title="Typography Precision" icon={<Type className="w-4 h-4" />}>
        <div className="space-y-3 pt-3">
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-300 uppercase tracking-wider">
              Anti-Aliasing
            </label>
            <select
              value={typographySettings.antialiasing}
              onChange={(e) => setTypographySettings(prev => ({
                ...prev,
                antialiasing: e.target.value as typeof typographySettings.antialiasing
              }))}
              className="w-full px-3 py-2 text-xs bg-gray-800 border border-gray-700 rounded-lg text-gray-200 focus:border-blue-500 focus:outline-none"
            >
              <option value="auto">Auto</option>
              <option value="antialiased">Antialiased (Clinical)</option>
              <option value="subpixel-antialiased">Subpixel (High-Contrast)</option>
            </select>
          </div>
          
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-300 uppercase tracking-wider">
              Text Rendering
            </label>
            <select
              value={typographySettings.textRendering}
              onChange={(e) => setTypographySettings(prev => ({
                ...prev,
                textRendering: e.target.value as typeof typographySettings.textRendering
              }))}
              className="w-full px-3 py-2 text-xs bg-gray-800 border border-gray-700 rounded-lg text-gray-200 focus:border-blue-500 focus:outline-none"
            >
              <option value="auto">Auto</option>
              <option value="optimizeSpeed">Speed</option>
              <option value="optimizeLegibility">Legibility (Medical)</option>
              <option value="geometricPrecision">Geometric Precision</option>
            </select>
          </div>
          
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs text-gray-400">
              <input
                type="checkbox"
                checked={typographySettings.fontSmoothing}
                onChange={(e) => setTypographySettings(prev => ({
                  ...prev,
                  fontSmoothing: e.target.checked
                }))}
                className="w-3 h-3 rounded border-gray-600 bg-gray-800 text-blue-500"
              />
              Enable Font Smoothing
            </label>
            <label className="flex items-center gap-2 text-xs text-gray-400">
              <input
                type="checkbox"
                checked={typographySettings.ligatures}
                onChange={(e) => setTypographySettings(prev => ({
                  ...prev,
                  ligatures: e.target.checked
                }))}
                className="w-3 h-3 rounded border-gray-600 bg-gray-800 text-blue-500"
              />
              Enable Ligatures
            </label>
          </div>
        </div>
      </EditorSection>
      
      <EditorSection title="Precision Spacing" icon={<Zap className="w-4 h-4" />}>
        <div className="space-y-3 pt-3">
          <PrecisionSlider
            label="Base Padding"
            value={spacingTokens.basePadding}
            onChange={(v) => setSpacingTokens({ basePadding: v })}
            min={0}
            max={64}
            step={1}
            unit="px"
            precision={0}
          />
          <PrecisionSlider
            label="Card Border Radius"
            value={spacingTokens.cardBorderRadius}
            onChange={(v) => setSpacingTokens({ cardBorderRadius: v })}
            min={0}
            max={32}
            step={0.5}
            unit="px"
            precision={1}
          />
          <PrecisionSlider
            label="Section Gap"
            value={spacingTokens.sectionGap}
            onChange={(v) => setSpacingTokens({ sectionGap: v })}
            min={0}
            max={128}
            step={4}
            unit="px"
            precision={0}
          />
          <PrecisionSlider
            label="Glow Intensity"
            value={spacingTokens.glowIntensity}
            onChange={(v) => setSpacingTokens({ glowIntensity: v })}
            min={0}
            max={1}
            step={0.01}
            precision={2}
          />
          <div className="p-2 bg-blue-900/20 rounded-lg border border-blue-500/20">
            <p className="text-[10px] text-blue-300 leading-relaxed">
              Spacing tokens are linked to the AtomicSectionRegistry. MedicalHero and DoctorCarousel sections scale white space in unison.
            </p>
          </div>
        </div>
      </EditorSection>
    </>
  );
}
