// ============================================
// Theme Configuration Engine - Design Tokens
// ============================================

export interface HSLColor {
  h: number;
  s: number;
  l: number;
  a?: number;
}

export interface RGBAColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

// Core color palette tokens
export interface ColorPalette {
  primary: HSLColor;
  primaryForeground: HSLColor;
  secondary: HSLColor;
  secondaryForeground: HSLColor;
  accent: HSLColor;
  accentForeground: HSLColor;
  warm: HSLColor;
  warmForeground: HSLColor;
  muted: HSLColor;
  mutedForeground: HSLColor;
  background: HSLColor;
  foreground: HSLColor;
  border: HSLColor;
  card: HSLColor;
  cardForeground: HSLColor;
}

// Semantic colors for feedback states
export interface SemanticColors {
  success: HSLColor;
  successForeground: HSLColor;
  warning: HSLColor;
  warningForeground: HSLColor;
  error: HSLColor;
  errorForeground: HSLColor;
  info: HSLColor;
  infoForeground: HSLColor;
}

// Surface & Panel system
export interface SurfaceConfig {
  baseLayer: {
    color: HSLColor;
    opacity: number;
  };
  elevatedPanel: {
    color: HSLColor;
    opacity: number;
    blur: number;
    elevation: number; // 0-5 shadow levels
  };
  glassmorphism: {
    color: HSLColor;
    opacity: number;
    blur: number;
    borderOpacity: number;
    saturation: number;
  };
}

// Background effects
export type MeshGradientStop = {
  color: HSLColor;
  position: { x: number; y: number };
};

export interface BackgroundEffects {
  type: 'solid' | 'linear-gradient' | 'radial-gradient' | 'mesh-gradient' | 'noise' | 'svg-pattern';
  solidColor?: HSLColor;
  linearGradient?: {
    angle: number;
    stops: Array<{ color: HSLColor; position: number }>;
  };
  radialGradient?: {
    shape: 'circle' | 'ellipse';
    position: { x: number; y: number };
    stops: Array<{ color: HSLColor; position: number }>;
  };
  meshGradient?: {
    stops: MeshGradientStop[];
    animated: boolean;
    speed: number;
  };
  noise?: {
    opacity: number;
    scale: number;
    animated: boolean;
  };
  svgPattern?: {
    pattern: 'dots' | 'grid' | 'diagonal' | 'hexagons' | 'waves' | 'crosses';
    color: HSLColor;
    opacity: number;
    scale: number;
  };
}

// Typography & barrier effects
export interface TypographyConfig {
  headingColor: HSLColor;
  bodyColor: HSLColor;
  linkColor: HSLColor;
  linkHoverColor: HSLColor;
  textShadow: {
    enabled: boolean;
    color: HSLColor;
    x: number;
    y: number;
    blur: number;
  };
  barrierEffect: {
    enabled: boolean;
    type: 'shadow' | 'outline' | 'glow';
    color: HSLColor;
    intensity: number;
  };
}

// Component scoping
export interface ComponentColors {
  navbar: {
    background: HSLColor;
    backgroundOpacity: number;
    blur: number;
    text: HSLColor;
    borderColor: HSLColor;
    borderGlow: boolean;
    borderGlowColor: HSLColor;
  };
  footer: {
    background: HSLColor;
    backgroundOpacity: number;
    text: HSLColor;
    borderColor: HSLColor;
  };
  sidebar: {
    background: HSLColor;
    backgroundOpacity: number;
    text: HSLColor;
    activeItem: HSLColor;
  };
  cards: {
    background: HSLColor;
    backgroundOpacity: number;
    text: HSLColor;
    borderColor: HSLColor;
    borderGlow: boolean;
    borderGlowColor: HSLColor;
    barrierShadow: {
      enabled: boolean;
      color: HSLColor;
      spread: number;
      blur: number;
    };
  };
}

// 3D Premium Background color configuration
export interface PremiumBackgroundConfig {
  colorLight: HSLColor;
  colorMid: HSLColor;
  colorDark: HSLColor;
  colorWarm: HSLColor;
  fallbackGradient: {
    from: HSLColor;
    via: HSLColor;
    to: HSLColor;
  };
  opacity: number;
}

// Stateful colors for interactive elements
export interface StatefulColors {
  hover: {
    brightness: number;
    scale: number;
  };
  active: {
    brightness: number;
    scale: number;
  };
  focus: {
    ringColor: HSLColor;
    ringWidth: number;
    ringOffset: number;
  };
}

// Complete theme configuration
export interface ThemeConfig {
  id: string;
  name: string;
  description: string;
  version: string;
  colors: ColorPalette;
  semantic: SemanticColors;
  surfaces: SurfaceConfig;
  backgroundEffects: BackgroundEffects;
  typography: TypographyConfig;
  components: ComponentColors;
  stateful: StatefulColors;
  premiumBackground: PremiumBackgroundConfig;
  visualStyles?: VisualStylesConfig;
  extendedPalette?: ExtendedColorPalette;
}

// Contrast check result
export interface ContrastResult {
  ratio: number;
  aa: boolean;
  aaLarge: boolean;
  aaa: boolean;
  aaaLarge: boolean;
  level: 'fail' | 'AA Large' | 'AA' | 'AAA';
}

// Visual Styles Engine - Advanced Gradient & Effect System
export interface GradientStop {
  color: HSLColor;
  position: number;
}

export interface LinearGradientConfig {
  angle: number;
  stops: GradientStop[];
}

export interface RadialGradientConfig {
  shape: 'circle' | 'ellipse';
  position: { x: number; y: number };
  stops: GradientStop[];
}

export interface GlowEffect {
  enabled: boolean;
  color: HSLColor;
  intensity: number;
  blur: number;
  spread: number;
}

export interface ElevationEffect {
  enabled: boolean;
  level: number;
  color: HSLColor;
  intensity: number;
}

export interface ObjectStyleConfig {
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

export interface VisualStylesConfig {
  containers: ObjectStyleConfig;
  panels: ObjectStyleConfig;
}

// Extended Color Palette for Medical Aesthetics
export interface ExtendedColorPalette {
  medicalTaupe: HSLColor;
  medicalParchment: HSLColor;
  deepEbonyTaupe: HSLColor;
  royalPlum: HSLColor;
  clinicalCalm: HSLColor;
  warmBeige: HSLColor;
  glassWhite: HSLColor;
}

// Theme preset identifier
export type ThemePresetId = 'light' | 'dark' | 'midnight' | 'cyberpunk' | 'royal-wellness' | 'clinical-calm' | 'digital-health' | 'holistic-earth' | 'velvet-suite' | 'amethyst-alabaster' | 'obsidian-orchid' | 'imperial-wellness' | 'gilded-orchid' | 'ethereal-sanctuary' | 'night-clinic' | 'imperial-silk';

// Export format
export type ExportFormat = 'json' | 'css';
