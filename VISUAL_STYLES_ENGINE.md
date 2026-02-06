# Visual Styles Engine Documentation

## Overview

The Visual Styles Engine is an advanced theming system integrated into the AMC Theme Editor that provides granular control over visual aesthetics with a focus on Medical Aesthetics design principles.

## Core Components

### 1. Visual Styles Engine Utilities (`src/utils/visualStylesEngine.ts`)

**Features:**
- **Color Manipulation**: Built on `colord` library with LCH and A11y plugins
- **WCAG 2.1 Contrast Checking**: Automatic contrast ratio calculation with AA/AAA compliance detection
- **OKLCH Conversion**: Superior gradient rendering without "gray dead zones"
- **Medical Aesthetics Palette Generator**: Specialized color system using refined HSL coordinates
- **Harmony Generation**: Complementary, analogous, and triadic color schemes

**Key Methods:**
```typescript
VisualStylesEngine.calculateContrast(fg, bg) // WCAG contrast checking
VisualStylesEngine.generateMedicalAestheticsPalette() // Medical luxury colors
VisualStylesEngine.generateHarmoniousPalette(baseColor) // Color harmonies
VisualStylesEngine.generateGlowShadow(glowEffect) // Luxury-constrained glow effects
VisualStylesEngine.generateElevationShadow(elevation) // 3D depth shadows
```

### 2. Global Palette Manager (`src/components/theme-editor/GlobalPaletteManager.tsx`)

**Purpose:** Centralized color system management with medical aesthetics focus.

**Features:**
- Extended color palette with 7 medical-specific colors:
  - Medical Taupe: `hsl(30, 22%, 63%)` - Warm brand color
  - Medical Parchment: `hsl(30, 15%, 95%)` - Background elegance
  - Deep Ebony-Taupe: `hsl(30, 25%, 15%)` - Legible text (no pure black)
  - Royal Plum: `hsl(285, 35%, 45%)` - Premium accent
  - Clinical Calm: `hsl(200, 18%, 92%)` - Professional serenity
  - Warm Beige: `hsl(30, 18%, 75%)` - Comfortable neutrals
  - Glass White: `hsla(0, 0%, 100%, 0.5)` - Glassmorphism base

- **One-Click Generators:**
  - "Generate Medical Luxury" - Applies medical aesthetics palette
  - "Harmonize" - Creates harmonious palette from primary color

- **Real-Time Contrast Checking:**
  - Background/Foreground contrast display
  - Primary/Primary Foreground contrast display
  - WCAG 2.1 compliance indicators (AA, AAA, AA Large)

- **Color Harmonies Visualization:**
  - Analogous colors
  - Complementary colors
  - Triadic colors

### 3. Effect Engine Panel (`src/components/theme-editor/EffectEnginePanel.tsx`)

**Purpose:** Object-specific styling controls for Containers and Panels with advanced gradient, glow, and elevation effects.

**Object Types:**
- **Containers**: Content wrappers with solid fills
- **Panels**: Elevated surfaces with gradient support

**Fill & Gradients:**
- **Solid**: Single color fill
- **Linear Gradient**: Multi-stop gradients with angle control (0-360°)
- **Radial Gradient**: Circle/ellipse gradients with position control

**Gradient Controls:**
- Add/remove gradient stops (minimum 2 stops)
- Per-stop color picker with HSL controls
- Per-stop position slider (0-100%)
- Angle control for linear gradients
- Shape selection for radial gradients (circle/ellipse)
- X/Y position control for radial gradients

**Glow & Elevation:**

**Glow Effect (Medical Luxury Constraints):**
- Multi-layered shadow system
- Inner edge: `inset 0 0 0 1px hsla(h, s%, 100%, 0.8)` - "Sanitary Glass" highlight
- Outer diffusion: Configurable blur (0-80px) at 15% opacity
- **Luxury Constraint**: Spread limited to 2px maximum for elegant shadows
- Intensity control (0-1)

**3D Elevation:**
- Depth levels (1-5)
- Each level adds progressive shadows
- Mathematical refinement: `y = level * 2px`, `blur = level * 4px`
- Configurable shadow color and intensity

**Glass & Shape:**
- Backdrop blur (0-48px) for glassmorphism
- Border radius (0-48px) for rounded corners

**Live Preview:**
- Real-time visual preview of current object styling
- Toggle preview on/off
- Shows combined effect of fill, glow, and elevation

### 4. Medical Aesthetics Premium Presets

Three professionally designed presets located in `src/data/medicalAestheticsPresets.ts`:

#### Medical Luxury (`medical-luxury`)
- **Primary**: Warm Taupe `hsl(30, 22%, 63%)`
- **Background**: Medical Parchment `hsl(30, 15%, 95%)`
- **Foreground**: Deep Ebony-Taupe `hsl(30, 25%, 15%)` - No pure black
- **Design Philosophy**: Warmth-focused with layered depth, elegant legibility
- **Use Case**: Premium medical aesthetics clinics

#### Warm Sanctuary (`warm-sanctuary`)
- **Primary**: Golden Beige `hsl(35, 28%, 65%)`
- **Background**: Cozy Cream `hsl(35, 18%, 94%)`
- **Design Philosophy**: Cozy wellness environment with warm tones
- **Use Case**: Spa-like medical environments, holistic wellness centers

#### Platinum Wellness (`platinum-wellness`)
- **Primary**: Cool Platinum `hsl(220, 8%, 75%)`
- **Background**: Soft Silver `hsl(220, 8%, 96%)`
- **Design Philosophy**: Cool, sophisticated with platinum accents
- **Use Case**: High-tech medical facilities, clinical environments

## Technology Stack

### Dependencies
- **colord**: Advanced color manipulation library
  - LCH plugin: Better perceptual color space
  - A11y plugin: WCAG contrast checking
- **zustand**: (Available for state management if needed)

### Integration Points
- `src/types/theme.ts`: Extended type definitions
- `src/contexts/ThemeConfigContext.tsx`: Theme state management
- `src/pages/ThemeEditor.tsx`: Main editor integration

## Extended Type System

### New Interfaces Added to `src/types/theme.ts`:

```typescript
// Gradient system
interface GradientStop {
  color: HSLColor;
  position: number;
}

interface LinearGradientConfig {
  angle: number;
  stops: GradientStop[];
}

interface RadialGradientConfig {
  shape: 'circle' | 'ellipse';
  position: { x: number; y: number };
  stops: GradientStop[];
}

// Effect system
interface GlowEffect {
  enabled: boolean;
  color: HSLColor;
  intensity: number;
  blur: number;
  spread: number; // Max 2px for luxury constraint
}

interface ElevationEffect {
  enabled: boolean;
  level: number; // 1-5
  color: HSLColor;
  intensity: number;
}

// Object styling
interface ObjectStyleConfig {
  fill: {
    type: 'solid' | 'linear-gradient' | 'radial-gradient';
    solidColor?: HSLColor;
    linearGradient?: LinearGradientConfig;
    radialGradient?: RadialGradientConfig;
  };
  glow: GlowEffect;
  elevation: ElevationEffect;
  borderRadius: number;
  backdropBlur: number;
}

interface VisualStylesConfig {
  containers: ObjectStyleConfig;
  panels: ObjectStyleConfig;
}

// Extended palette
interface ExtendedColorPalette {
  medicalTaupe: HSLColor;
  medicalParchment: HSLColor;
  deepEbonyTaupe: HSLColor;
  royalPlum: HSLColor;
  clinicalCalm: HSLColor;
  warmBeige: HSLColor;
  glassWhite: HSLColor;
}
```

### Updated ThemeConfig:
```typescript
interface ThemeConfig {
  // ... existing properties
  visualStyles?: VisualStylesConfig;
  extendedPalette?: ExtendedColorPalette;
}
```

## Medical Aesthetics Design Principles

### 1. Color Philosophy
- **No Pure Black**: Replace `#000000` with `hsl(30, 25%, 15%)` for elegant legibility
- **Warm Base**: HSL coordinates centered around 30° hue for warmth
- **Refined Saturation**: 15-25% saturation for sophistication
- **High Lightness**: 90-98% lightness for backgrounds (medical parchment aesthetic)

### 2. Glow Effect Constraints
- **Luxury Constraint**: Spread limited to 2px to avoid "muddy" shadows
- **Multi-layered**: Inner edge + outer diffusion for depth
- **Sanitary Glass Highlight**: `inset 0 0 0 1px hsla(h, s%, 100%, 0.8)`
- **Professional Opacity**: 15% opacity on outer glow for subtlety

### 3. Elevation Mathematics
```
For level n (1-5):
  y-offset = n × 2px
  blur = n × 4px
  opacity = intensity × (0.15 - n × 0.02)
```

### 4. Glassmorphism
- 24px backdrop blur standard
- 95% opacity backgrounds
- 18-20% border opacity
- HSLA with alpha channel for transparency

## Usage Examples

### Generate Medical Palette
```typescript
import { VisualStylesEngine } from '@/utils/visualStylesEngine';

const palette = VisualStylesEngine.generateMedicalAestheticsPalette(30);
// Returns: { primary, backgroundParchment, foregroundTaupe, muted, glassBase }
```

### Check Contrast
```typescript
const contrast = VisualStylesEngine.calculateContrast(
  { h: 30, s: 25, l: 15 }, // Deep Ebony-Taupe text
  { h: 30, s: 15, l: 95 }  // Medical Parchment background
);
console.log(contrast.ratio); // e.g., 12.5:1
console.log(contrast.level); // "AAA"
console.log(contrast.aaa);   // true
```

### Generate Glow Shadow
```typescript
const glow: GlowEffect = {
  enabled: true,
  color: { h: 30, s: 22, l: 63 },
  intensity: 0.15,
  blur: 40,
  spread: 1
};

const shadow = VisualStylesEngine.generateGlowShadow(glow);
// Returns: "inset 0 0 0 1px hsla(30, 22%, 100%, 0.8), 0 0 40px 1px hsla(30, 22%, 63%, 0.15)"
```

### Apply Object Styling
```typescript
const config: ObjectStyleConfig = {
  fill: {
    type: 'linear-gradient',
    linearGradient: {
      angle: 135,
      stops: [
        { color: { h: 30, s: 18, l: 98 }, position: 0 },
        { color: { h: 285, s: 15, l: 95 }, position: 100 }
      ]
    }
  },
  glow: { enabled: true, color: { h: 285, s: 35, l: 45 }, intensity: 0.12, blur: 32, spread: 0.5 },
  elevation: { enabled: true, level: 3, color: { h: 0, s: 0, l: 0 }, intensity: 0.08 },
  borderRadius: 20,
  backdropBlur: 20
};

const styles = VisualStylesEngine.generateObjectStyleCSS(config);
// Returns: { background, boxShadow, backdropFilter, borderRadius }
```

## Theme Editor Integration

The Visual Styles Engine is integrated into the Theme Editor with two new primary tabs:

1. **Palette Tab** (Default): Global Palette Manager
   - Medical aesthetics colors
   - Contrast checking
   - Color harmonies
   - One-click generators

2. **Effects Tab**: Effect Engine Panel
   - Container/Panel object selection
   - Fill & gradient controls
   - Glow & elevation effects
   - Glass & shape properties
   - Live preview

## Export Formats

The engine supports both JSON and CSS export:

### JSON Export
Complete theme configuration including:
- Extended palette
- Visual styles config
- All gradient definitions
- Effect configurations

### CSS Export
Compiled CSS variables:
```css
:root {
  /* Extended Palette */
  --medical-taupe: hsl(30, 22%, 63%);
  --medical-parchment: hsl(30, 15%, 95%);
  --deep-ebony-taupe: hsl(30, 25%, 15%);
  
  /* Visual Styles (generated dynamically) */
  --container-gradient: linear-gradient(135deg, ...);
  --container-glow: inset 0 0 0 1px ..., 0 0 40px ...;
  --panel-elevation: 0 2px 4px ..., 0 4px 8px ...;
}
```

## Best Practices

1. **Contrast First**: Always check contrast ratios before finalizing colors
2. **Luxury Constraints**: Respect the 2px spread maximum for professional aesthetics
3. **Medical Context**: Use warm tones (hue 30-40) for comfort, cool tones (hue 200-220) for clinical
4. **Glassmorphism**: 24px blur + 0.5 opacity for optimal glass effect
5. **Gradient Smoothness**: Use OKLCH internally for gradients to avoid muddy midpoints
6. **Accessibility**: Target AAA compliance (7:1 ratio) for body text

## Future Enhancements

Potential areas for expansion:
- [ ] Animation presets for glow effects
- [ ] CSS Variable live injection for real-time preview
- [ ] Preset inheritance and composition
- [ ] Advanced gradient mesh editor
- [ ] Color blindness simulation
- [ ] AI-powered color palette suggestions
- [ ] Theme A/B testing framework

## Support

For questions or issues with the Visual Styles Engine:
- Review type definitions in `src/types/theme.ts`
- Check utility functions in `src/utils/visualStylesEngine.ts`
- Examine preset examples in `src/data/medicalAestheticsPresets.ts`

## Version History

### v2.0.0 (Current)
- Initial Visual Styles Engine implementation
- Global Palette Manager with medical aesthetics focus
- Effect Engine with gradient, glow, and elevation controls
- Three premium medical aesthetics presets
- WCAG 2.1 contrast checking with colord
- OKLCH gradient rendering support
