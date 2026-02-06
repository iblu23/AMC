import { useMemo } from 'react';
import { useVisualStylesStore, TYPOGRAPHY_RATIOS } from '@/stores/visualStylesStore';
import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import { colord, extend } from 'colord';
import a11yPlugin from 'colord/plugins/a11y';
import { AlertTriangle, Check, Type, Sliders, Eye } from 'lucide-react';
import EditorSection from './EditorSection';
import SliderField from './SliderField';

extend([a11yPlugin]);

// Deep Ebony-Taupe for WCAG fallback
const DEEP_EBONY_TAUPE = { h: 30, s: 25, l: 15 };

interface ContrastCheck {
  ratio: number;
  passes: boolean;
  level: 'fail' | 'AA Large' | 'AA' | 'AAA';
}

function checkContrast(fg: { h: number; s: number; l: number }, bg: { h: number; s: number; l: number }): ContrastCheck {
  const fgColor = colord({ h: fg.h, s: fg.s, l: fg.l });
  const bgColor = colord({ h: bg.h, s: bg.s, l: bg.l });
  const ratio = fgColor.contrast(bgColor);
  
  return {
    ratio: Math.round(ratio * 100) / 100,
    passes: ratio >= 4.5,
    level: ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA Large' : 'fail',
  };
}

function autoFixContrast(fg: { h: number; s: number; l: number }, bg: { h: number; s: number; l: number }): { h: number; s: number; l: number } {
  const contrast = checkContrast(fg, bg);
  if (contrast.ratio >= 4.5) return fg;
  
  // Shift toward Deep Ebony-Taupe for accessibility
  let adjusted = { ...fg };
  let iterations = 0;
  
  while (iterations < 20) {
    const current = checkContrast(adjusted, bg);
    if (current.ratio >= 4.5) break;
    
    // Interpolate toward DEEP_EBONY_TAUPE
    adjusted = {
      h: adjusted.h + (DEEP_EBONY_TAUPE.h - adjusted.h) * 0.15,
      s: adjusted.s + (DEEP_EBONY_TAUPE.s - adjusted.s) * 0.15,
      l: Math.max(10, adjusted.l - 5),
    };
    iterations++;
  }
  
  return adjusted;
}

export default function TypographyScaleEngine() {
  const { theme, updateTheme } = useThemeConfig();
  const { 
    typography, 
    setTypography, 
    calculateFontSize 
  } = useVisualStylesStore();

  // Calculate all heading sizes
  const sizes = useMemo(() => ({
    h1: calculateFontSize(3),
    h2: calculateFontSize(2),
    h3: calculateFontSize(1),
    body: calculateFontSize(0),
    small: calculateFontSize(-1),
  }), [calculateFontSize]);

  // Contrast checks
  const headingContrast = useMemo(() => 
    checkContrast(theme.typography.headingColor, theme.colors.background),
    [theme.typography.headingColor, theme.colors.background]
  );
  
  const bodyContrast = useMemo(() => 
    checkContrast(theme.typography.bodyColor, theme.colors.background),
    [theme.typography.bodyColor, theme.colors.background]
  );

  // Auto-fix contrast
  const handleAutoFixHeading = () => {
    const fixed = autoFixContrast(theme.typography.headingColor, theme.colors.background);
    updateTheme((prev) => ({
      ...prev,
      typography: { ...prev.typography, headingColor: fixed },
    }));
  };

  const handleAutoFixBody = () => {
    const fixed = autoFixContrast(theme.typography.bodyColor, theme.colors.background);
    updateTheme((prev) => ({
      ...prev,
      typography: { ...prev.typography, bodyColor: fixed },
    }));
  };

  return (
    <div className="space-y-4">
      <EditorSection title="Typography Scale Engine" icon={<Type className="w-4 h-4" />}>
        <div className="space-y-4">
          {/* Scale Ratio Selector */}
          <div>
            <label className="block text-xs text-gray-400 mb-1.5">Scale Ratio</label>
            <div className="grid grid-cols-2 gap-1.5">
              {Object.entries(TYPOGRAPHY_RATIOS).map(([key, { name, value }]) => (
                <button
                  key={key}
                  onClick={() => setTypography({ scaleRatio: value })}
                  className={`px-2 py-1.5 text-xs rounded-lg transition-all ${
                    Math.abs(typography.scaleRatio - value) < 0.01
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                  }`}
                >
                  {name} ({value})
                </button>
              ))}
            </div>
          </div>

          {/* Custom Scale Slider */}
          <SliderField
            label={`Custom Scale (${typography.scaleRatio.toFixed(3)})`}
            value={typography.scaleRatio}
            onChange={(v) => setTypography({ scaleRatio: v })}
            min={1.1}
            max={2.0}
            step={0.01}
          />

          {/* Base Size */}
          <SliderField
            label={`Base Size (${typography.baseSize}px)`}
            value={typography.baseSize}
            onChange={(v) => setTypography({ baseSize: v })}
            min={12}
            max={24}
            step={1}
          />

          {/* Typography Preview */}
          <div className="mt-4 p-4 rounded-xl bg-[hsl(30,15%,95%)] border border-[hsl(30,18%,85%)]">
            <div className="space-y-3">
              <h1 
                style={{ 
                  fontSize: `${sizes.h1}px`, 
                  fontFamily: typography.headingFont,
                  letterSpacing: `${typography.kerningH1}em`,
                  lineHeight: typography.lineHeight,
                  color: `hsl(${theme.typography.headingColor.h}, ${theme.typography.headingColor.s}%, ${theme.typography.headingColor.l}%)`,
                }}
                className="font-semibold"
              >
                H1 Heading ({sizes.h1.toFixed(1)}px)
              </h1>
              <h2 
                style={{ 
                  fontSize: `${sizes.h2}px`, 
                  fontFamily: typography.headingFont,
                  letterSpacing: `${typography.kerningH2}em`,
                  lineHeight: typography.lineHeight,
                  color: `hsl(${theme.typography.headingColor.h}, ${theme.typography.headingColor.s}%, ${theme.typography.headingColor.l}%)`,
                }}
                className="font-medium"
              >
                H2 Heading ({sizes.h2.toFixed(1)}px)
              </h2>
              <h3 
                style={{ 
                  fontSize: `${sizes.h3}px`, 
                  fontFamily: typography.headingFont,
                  letterSpacing: `${typography.kerningH3}em`,
                  lineHeight: typography.lineHeight,
                  color: `hsl(${theme.typography.headingColor.h}, ${theme.typography.headingColor.s}%, ${theme.typography.headingColor.l}%)`,
                }}
              >
                H3 Heading ({sizes.h3.toFixed(1)}px)
              </h3>
              <p 
                style={{ 
                  fontSize: `${sizes.body}px`, 
                  fontFamily: typography.bodyFont,
                  letterSpacing: `${typography.kerningBody}em`,
                  lineHeight: typography.lineHeight,
                  color: `hsl(${theme.typography.bodyColor.h}, ${theme.typography.bodyColor.s}%, ${theme.typography.bodyColor.l}%)`,
                }}
              >
                Body text (Base: {sizes.body.toFixed(1)}px)
              </p>
              <p 
                style={{ 
                  fontSize: `${sizes.small}px`, 
                  fontFamily: typography.bodyFont,
                  color: `hsl(${theme.typography.bodyColor.h}, ${theme.typography.bodyColor.s}%, ${Math.min(100, theme.typography.bodyColor.l + 15)}%)`,
                }}
              >
                Small text ({sizes.small.toFixed(1)}px)
              </p>
            </div>
          </div>
        </div>
      </EditorSection>

      <EditorSection title="Variable Font Tuning" icon={<Sliders className="w-4 h-4" />}>
        <div className="space-y-3">
          {/* Kerning Controls */}
          <SliderField
            label={`H1 Letter Spacing (${typography.kerningH1}em)`}
            value={typography.kerningH1}
            onChange={(v) => setTypography({ kerningH1: v })}
            min={-0.05}
            max={0.15}
            step={0.005}
          />
          <SliderField
            label={`H2 Letter Spacing (${typography.kerningH2}em)`}
            value={typography.kerningH2}
            onChange={(v) => setTypography({ kerningH2: v })}
            min={-0.05}
            max={0.1}
            step={0.005}
          />
          <SliderField
            label={`H3 Letter Spacing (${typography.kerningH3}em)`}
            value={typography.kerningH3}
            onChange={(v) => setTypography({ kerningH3: v })}
            min={-0.03}
            max={0.08}
            step={0.005}
          />
          <SliderField
            label={`Body Letter Spacing (${typography.kerningBody}em)`}
            value={typography.kerningBody}
            onChange={(v) => setTypography({ kerningBody: v })}
            min={-0.02}
            max={0.05}
            step={0.005}
          />

          {/* Line Height */}
          <SliderField
            label={`Line Height (${typography.lineHeight})`}
            value={typography.lineHeight}
            onChange={(v) => setTypography({ lineHeight: v })}
            min={1.2}
            max={2.0}
            step={0.05}
          />

          {/* Optical Size */}
          <SliderField
            label={`Optical Size (${typography.opticalSize})`}
            value={typography.opticalSize}
            onChange={(v) => setTypography({ opticalSize: v })}
            min={0.8}
            max={1.2}
            step={0.05}
          />
        </div>
      </EditorSection>

      <EditorSection title="Accessibility Automator" icon={<Eye className="w-4 h-4" />}>
        <div className="space-y-3">
          {/* Heading Contrast */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-gray-800/50">
            <div className="flex items-center gap-2">
              {headingContrast.passes ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400" />
              )}
              <div>
                <p className="text-xs text-gray-300">Heading Contrast</p>
                <p className="text-[10px] text-gray-500">
                  {headingContrast.ratio}:1 ({headingContrast.level})
                </p>
              </div>
            </div>
            {!headingContrast.passes && (
              <button
                onClick={handleAutoFixHeading}
                className="px-2 py-1 text-[10px] font-semibold rounded bg-amber-600/20 text-amber-400 hover:bg-amber-600/30"
              >
                Auto-Fix
              </button>
            )}
          </div>

          {/* Body Contrast */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-gray-800/50">
            <div className="flex items-center gap-2">
              {bodyContrast.passes ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400" />
              )}
              <div>
                <p className="text-xs text-gray-300">Body Contrast</p>
                <p className="text-[10px] text-gray-500">
                  {bodyContrast.ratio}:1 ({bodyContrast.level})
                </p>
              </div>
            </div>
            {!bodyContrast.passes && (
              <button
                onClick={handleAutoFixBody}
                className="px-2 py-1 text-[10px] font-semibold rounded bg-amber-600/20 text-amber-400 hover:bg-amber-600/30"
              >
                Auto-Fix
              </button>
            )}
          </div>

          <p className="text-[10px] text-gray-500 mt-2">
            WCAG AA requires 4.5:1 contrast ratio. Auto-fix shifts colors toward Deep Ebony-Taupe (hsl(30, 25%, 15%)) for optimal medical aesthetics.
          </p>
        </div>
      </EditorSection>

      {/* Font Family Selectors */}
      <EditorSection title="Font Families" icon={<Type className="w-4 h-4" />}>
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-gray-400 mb-1.5">Heading Font</label>
            <select
              value={typography.headingFont}
              onChange={(e) => setTypography({ headingFont: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-gray-800 border border-gray-700 rounded-lg text-gray-200"
            >
              <option value="Playfair Display">Playfair Display</option>
              <option value="Cormorant Garamond">Cormorant Garamond</option>
              <option value="Libre Baskerville">Libre Baskerville</option>
              <option value="Lora">Lora</option>
              <option value="Merriweather">Merriweather</option>
              <option value="Inter">Inter</option>
              <option value="Poppins">Poppins</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1.5">Body Font</label>
            <select
              value={typography.bodyFont}
              onChange={(e) => setTypography({ bodyFont: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-gray-800 border border-gray-700 rounded-lg text-gray-200"
            >
              <option value="Inter">Inter</option>
              <option value="Open Sans">Open Sans</option>
              <option value="Lato">Lato</option>
              <option value="Source Sans Pro">Source Sans Pro</option>
              <option value="Nunito">Nunito</option>
              <option value="Roboto">Roboto</option>
            </select>
          </div>
        </div>
      </EditorSection>
    </div>
  );
}
