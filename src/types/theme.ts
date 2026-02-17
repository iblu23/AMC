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
    type:
        | 'solid'
        | 'linear-gradient'
        | 'radial-gradient'
        | 'mesh-gradient'
        | 'noise'
        | 'svg-pattern';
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

// Decorative line colors (independent from CTA / primary palette)
export interface DecorativeLineColors {
    color1: HSLColor; // left band  — defaults to primary
    color2: HSLColor; // right band — defaults to accent
}

// Gradient glow effect for section objects on the home page
export interface GradientGlowConfig {
    color1: HSLColor; // start color — defaults to primary
    color2: HSLColor; // end color  — defaults to accent
    opacity: number; // 0–1, defaults to 0.35
    blur: number; // px, defaults to 32
    spread: number; // px, defaults to 8
}

// Hero Glass Panel layout configuration
export interface HeroGlassPanelConfig {
    radius: number; // px, defaults to 20
    maxWidth: number; // px, defaults to 1600
    minHeight: number; // px, defaults to 0
    padding: number; // px, defaults to 24
}

// Absolute positioning and sizing for drag-resize system
export interface ElementPosition {
    x: number; // px from left
    y: number; // px from top
    width: number; // px
    height: number; // px
    locked?: boolean; // prevent accidental moves
    section?: string; // parent section ID for cross-section drag
}

// Hero section layout dimensions (carousel, LC panel, text containers)
export interface HeroLayoutConfig {
    carouselMaxWidth?: number; // px, defaults to 1024 (4xl)
    carouselAspectRatio?: string; // defaults to '16/7'
    lcPanelMaxWidth?: number; // px, defaults to 1024
    lcPanelMinHeight?: number; // px, defaults to 0
    headlineMaxWidth?: number; // px, defaults to 900
    descriptionMaxWidth?: number; // px, defaults to 800
    // Absolute positioning for drag-resize mode
    glassPanelPosition?: ElementPosition;
    carouselPosition?: ElementPosition;
    lcPanelPosition?: ElementPosition;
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
    decorativeLines?: DecorativeLineColors;
    gradientGlow?: GradientGlowConfig;
    heroGlassPanel?: HeroGlassPanelConfig;
    heroLayout?: HeroLayoutConfig;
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
// Comprehensive Purple-White-Beige Luxury Medical Color System
export interface ExtendedColorPalette {
    // Legacy warm taupes (preserved for compatibility)
    medicalTaupe: HSLColor;
    medicalParchment: HSLColor;
    deepEbonyTaupe: HSLColor;
    royalPlum: HSLColor;
    clinicalCalm: HSLColor;
    warmBeige: HSLColor;
    glassWhite: HSLColor;

    // Comprehensive Beige Scale (based on #CEA277 - luxury medical beige)
    beigeRichest: HSLColor; // #CEA277 base - h:30 s:47% l:64% - Rich golden beige for CTAs
    beigeRich: HSLColor; // Slightly lighter - h:30 s:42% l:70% - Warm accents
    beigeMedium: HSLColor; // Medium tone - h:30 s:35% l:78% - Borders, dividers
    beigeLight: HSLColor; // Light variant - h:30 s:28% l:86% - Subtle backgrounds
    beigeLightest: HSLColor; // Lightest - h:30 s:22% l:93% - Card backgrounds
    beigePearl: HSLColor; // Pearl white-beige - h:30 s:15% l:97% - Primary backgrounds

    // Beige with purple undertones (bridge colors)
    beigeIris: HSLColor; // Purple-washed parchment - h:285 s:18% l:91% - Glass header tint
    beigeCashmere: HSLColor; // Rose-purple junction - h:315 s:12% l:88% - Hover states
    beigePlum: HSLColor; // Beige-plum hybrid - h:310 s:25% l:75% - Soft transitions
    beigeOrchid: HSLColor; // Beige-orchid - h:300 s:20% l:82% - Elegant highlights

    // Dark beiges for contrast
    beigeDeep: HSLColor; // Deep beige - h:30 s:38% l:48% - Strong accents
    beigeDark: HSLColor; // Dark beige-brown - h:28 s:35% l:35% - Text on light bg
    beigeEbony: HSLColor; // Darkest beige-brown - h:25 s:32% l:22% - Headlines
}

// Theme preset identifier
export type ThemePresetId =
    | 'light'
    | 'dark'
    | 'midnight'
    | 'cyberpunk'
    | 'royal-wellness'
    | 'clinical-calm'
    | 'digital-health'
    | 'holistic-earth'
    | 'velvet-suite'
    | 'amethyst-alabaster'
    | 'obsidian-orchid'
    | 'imperial-wellness'
    | 'gilded-orchid'
    | 'ethereal-sanctuary'
    | 'night-clinic'
    | 'imperial-silk';

// Export format
export type ExportFormat = 'json' | 'css';
