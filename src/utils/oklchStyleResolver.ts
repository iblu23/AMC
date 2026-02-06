/**
 * OKLCH Style Resolver
 * 
 * Generates CSS Custom Properties from OKLCH color values and theme configuration.
 * Replaces legacy HSL static helpers with dynamic token-based injection.
 * 
 * Features:
 * - OKLCH to CSS conversion with proper color space math
 * - Multi-layer shadow stack generation (luxury elevation)
 * - CSS Custom Properties injection into iframe head
 * - Real-time token sync via BroadcastChannel
 */

import type { ThemeConfig, HSLColor } from '@/types/theme';
import { hslToOKLCH, oklchToCSS, type OKLCHColor } from '@/utils/designTokenSync';
import type { SiteManifest, LuxuryToneConfig } from '@/data/siteMapHierarchy';

// ─── Shadow Layer Types ────────────────────────────────────────────────────────

export interface ShadowLayer {
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: OKLCHColor;
  inset?: boolean;
}

export interface ShadowStack {
  layers: ShadowLayer[];
}

// ─── Default Shadow Presets for Medical Equipment Cards ────────────────────────

export const SHADOW_PRESETS = {
  medical: {
    layers: [
      { x: 0, y: 1, blur: 2, spread: 0, color: { l: 0, c: 0, h: 0, a: 0.05 } },
      { x: 0, y: 4, blur: 8, spread: -1, color: { l: 0, c: 0, h: 0, a: 0.08 } },
      { x: 0, y: 10, blur: 20, spread: -3, color: { l: 0, c: 0, h: 0, a: 0.1 } },
      { x: 0, y: 20, blur: 40, spread: -5, color: { l: 0, c: 0, h: 0, a: 0.08 } },
    ],
  },
  elevated: {
    layers: [
      { x: 0, y: 2, blur: 4, spread: 0, color: { l: 0, c: 0, h: 0, a: 0.04 } },
      { x: 0, y: 8, blur: 16, spread: -2, color: { l: 0, c: 0, h: 0, a: 0.06 } },
      { x: 0, y: 16, blur: 32, spread: -4, color: { l: 0, c: 0, h: 0, a: 0.08 } },
    ],
  },
  glass: {
    layers: [
      { x: 0, y: 1, blur: 3, spread: 0, color: { l: 1, c: 0, h: 0, a: 0.1 }, inset: true },
      { x: 0, y: 4, blur: 12, spread: -2, color: { l: 0, c: 0, h: 0, a: 0.1 } },
    ],
  },
  glow: {
    layers: [
      { x: 0, y: 0, blur: 8, spread: 0, color: { l: 0.7, c: 0.15, h: 280, a: 0.3 } },
      { x: 0, y: 0, blur: 20, spread: 0, color: { l: 0.7, c: 0.1, h: 280, a: 0.2 } },
    ],
  },
};

// ─── Shadow Stack CSS Generation ───────────────────────────────────────────────

export function generateShadowStackCSS(stack: ShadowStack): string {
  if (!stack.layers || stack.layers.length === 0) return 'none';
  
  return stack.layers
    .map(layer => {
      const inset = layer.inset ? 'inset ' : '';
      const color = oklchToCSS(layer.color);
      return `${inset}${layer.x}px ${layer.y}px ${layer.blur}px ${layer.spread}px ${color}`;
    })
    .join(', ');
}

export function generateShadowStackFromLayers(layers: ShadowLayer[]): string {
  return generateShadowStackCSS({ layers });
}

// ─── HSL to OKLCH CSS Helpers ──────────────────────────────────────────────────

export function hslToOKLCHCSS(hsl: HSLColor): string {
  const oklch = hslToOKLCH(hsl);
  return oklchToCSS(oklch);
}

export function hslToOKLCHCSSAlpha(hsl: HSLColor, alpha: number): string {
  const oklch = hslToOKLCH(hsl);
  return oklchToCSS({ ...oklch, a: alpha });
}

// ─── Global Token Generation ───────────────────────────────────────────────────

export interface GlobalTokens {
  // Core palette
  '--medical-primary': string;
  '--medical-primary-dark': string;
  '--medical-primary-light': string;
  '--medical-bg': string;
  '--medical-bg-subtle': string;
  '--medical-fg': string;
  '--medical-fg-muted': string;
  
  // Card system
  '--card-bg': string;
  '--card-bg-elevated': string;
  '--card-border': string;
  '--card-border-glow': string;
  '--card-radius': string;
  '--card-shadow': string;
  '--card-shadow-medical': string;
  '--card-shadow-elevated': string;
  
  // Glass effects
  '--glass-bg': string;
  '--glass-blur': string;
  '--glass-border': string;
  '--glass-saturation': string;
  
  // Typography
  '--text-hero-headline': string;
  '--text-section-headline': string;
  '--text-card-title': string;
  '--text-body': string;
  '--text-muted': string;
  
  // Shadows
  '--shadow-hero-headline': string;
  '--shadow-cta-primary': string;
  
  // Interactive
  '--focus-ring': string;
  '--focus-ring-offset': string;
  
  // Spacing (derived)
  '--section-padding': string;
  '--section-gap': string;
  
  // Glow effects
  '--glow-primary': string;
  '--glow-intensity': string;
  
  [key: string]: string;
}

export function generateGlobalTokens(theme: ThemeConfig): GlobalTokens {
  const primary = theme.colors.primary;
  const bg = theme.colors.background;
  const fg = theme.colors.foreground;
  const glass = theme.surfaces.glassmorphism;
  const cards = theme.components.cards;
  
  // Generate multi-layer shadow stack for medical cards
  const medicalShadow = generateShadowStackCSS({
    layers: [
      { x: 0, y: 1, blur: 2, spread: 0, color: { l: 0, c: 0, h: 0, a: 0.04 } },
      { x: 0, y: 4, blur: cards.barrierShadow.blur / 2, spread: -1, color: { l: 0, c: 0, h: primary.h, a: 0.06 } },
      { x: 0, y: 8, blur: cards.barrierShadow.blur, spread: -2, color: { l: 0, c: 0, h: primary.h, a: 0.08 } },
      { x: 0, y: 16, blur: cards.barrierShadow.blur * 1.5, spread: -4, color: { l: 0, c: 0, h: primary.h, a: 0.06 } },
    ],
  });
  
  // Generate glow shadow for card borders
  const primaryOKLCH = hslToOKLCH(primary);
  const glowShadow = generateShadowStackCSS({
    layers: [
      { x: 0, y: 0, blur: 8, spread: 0, color: { ...primaryOKLCH, l: 0.8, a: 0.15 } },
      { x: 0, y: 0, blur: 16, spread: 0, color: { ...primaryOKLCH, l: 0.7, a: 0.1 } },
    ],
  });
  
  return {
    // Core palette (OKLCH)
    '--medical-primary': hslToOKLCHCSS(primary),
    '--medical-primary-dark': hslToOKLCHCSS({ ...primary, l: Math.max(10, primary.l - 20) }),
    '--medical-primary-light': hslToOKLCHCSS({ ...primary, l: Math.min(95, primary.l + 20) }),
    '--medical-bg': hslToOKLCHCSS(bg),
    '--medical-bg-subtle': hslToOKLCHCSSAlpha(bg, 0.8),
    '--medical-fg': hslToOKLCHCSS(fg),
    '--medical-fg-muted': hslToOKLCHCSSAlpha(fg, 0.7),
    
    // Card system
    '--card-bg': hslToOKLCHCSSAlpha(cards.background, cards.backgroundOpacity),
    '--card-bg-elevated': hslToOKLCHCSSAlpha(cards.background, Math.min(1, cards.backgroundOpacity + 0.1)),
    '--card-border': hslToOKLCHCSS(cards.borderColor),
    '--card-border-glow': hslToOKLCHCSSAlpha(cards.borderGlowColor, 0.3),
    '--card-radius': `${12}px`,
    '--card-shadow': `0 4px 6px -1px ${hslToOKLCHCSSAlpha({ h: 0, s: 0, l: 0 }, 0.1)}`,
    '--card-shadow-medical': medicalShadow,
    '--card-shadow-elevated': generateShadowStackCSS(SHADOW_PRESETS.elevated),
    
    // Glass effects
    '--glass-bg': hslToOKLCHCSSAlpha(glass.color, glass.opacity),
    '--glass-blur': `blur(${glass.blur}px)`,
    '--glass-border': `rgba(255, 255, 255, ${glass.borderOpacity})`,
    '--glass-saturation': `saturate(${glass.saturation})`,
    
    // Typography
    '--text-hero-headline': hslToOKLCHCSS(theme.typography.headingColor),
    '--text-section-headline': hslToOKLCHCSS(theme.typography.headingColor),
    '--text-card-title': hslToOKLCHCSS(cards.text),
    '--text-body': hslToOKLCHCSS(theme.typography.bodyColor),
    '--text-muted': hslToOKLCHCSSAlpha(theme.typography.bodyColor, 0.7),
    
    // Shadows
    '--shadow-hero-headline': theme.typography.barrierEffect.enabled
      ? `0 2px ${theme.typography.barrierEffect.intensity * 8}px ${hslToOKLCHCSSAlpha(theme.typography.barrierEffect.color, 0.5)}`
      : 'none',
    '--shadow-cta-primary': `0 4px 14px ${hslToOKLCHCSSAlpha(primary, 0.3)}`,
    
    // Interactive
    '--focus-ring': hslToOKLCHCSSAlpha(theme.stateful.focus.ringColor, 0.5),
    '--focus-ring-offset': '2px',
    
    // Spacing
    '--section-padding': '4rem',
    '--section-gap': '2rem',
    
    // Glow effects
    '--glow-primary': glowShadow,
    '--glow-intensity': '1',
  };
}

// ─── Extended Token Generation (Page/Section Specific) ─────────────────────────

export function generateExtendedTokens(theme: ThemeConfig): Record<string, string> {
  const primary = theme.colors.primary;
  const accent = theme.colors.accent;
  const semantic = theme.semantic;
  
  return {
    // Icon tokens
    '--icon-primary': hslToOKLCHCSS(primary),
    '--icon-accent': hslToOKLCHCSS(accent),
    '--icon-category': hslToOKLCHCSS(primary),
    '--icon-glow': `drop-shadow(0 0 8px ${hslToOKLCHCSSAlpha(primary, 0.4)})`,
    '--icon-glow-accent': `drop-shadow(0 0 8px ${hslToOKLCHCSSAlpha(accent, 0.4)})`,
    '--icon-category-glow': `drop-shadow(0 0 6px ${hslToOKLCHCSSAlpha(primary, 0.3)})`,
    '--icon-category-bg': hslToOKLCHCSSAlpha(primary, 0.1),
    
    // Badge tokens
    '--badge-bg-success': hslToOKLCHCSSAlpha(semantic.success, 0.15),
    '--badge-text-success': hslToOKLCHCSS(semantic.success),
    '--badge-border-success': hslToOKLCHCSSAlpha(semantic.success, 0.3),
    '--badge-bg-info': hslToOKLCHCSSAlpha(semantic.info, 0.15),
    '--badge-text-info': hslToOKLCHCSS(semantic.info),
    '--badge-price-bg': hslToOKLCHCSSAlpha(primary, 0.1),
    '--badge-price-text': hslToOKLCHCSS(primary),
    '--badge-price-glow': `0 0 12px ${hslToOKLCHCSSAlpha(primary, 0.2)}`,
    '--badge-radius': '9999px',
    '--badge-date-bg': hslToOKLCHCSSAlpha(theme.colors.muted, 0.5),
    '--badge-date-text': hslToOKLCHCSS(theme.colors.mutedForeground),
    
    // Button tokens
    '--btn-filter-bg': hslToOKLCHCSSAlpha(theme.colors.muted, 0.5),
    '--btn-filter-text': hslToOKLCHCSS(theme.colors.mutedForeground),
    '--btn-filter-border': hslToOKLCHCSSAlpha(theme.colors.border, 0.5),
    '--btn-filter-bg-active': hslToOKLCHCSS(primary),
    '--btn-filter-text-active': hslToOKLCHCSS(theme.colors.primaryForeground),
    '--btn-filter-glow-active': `0 0 16px ${hslToOKLCHCSSAlpha(primary, 0.4)}`,
    '--bg-cta-primary': hslToOKLCHCSS(primary),
    '--text-cta-primary': hslToOKLCHCSS(theme.colors.primaryForeground),
    '--radius-cta': '9999px',
    '--btn-submit-bg': hslToOKLCHCSS(primary),
    '--btn-submit-text': hslToOKLCHCSS(theme.colors.primaryForeground),
    '--btn-submit-shadow': `0 4px 14px ${hslToOKLCHCSSAlpha(primary, 0.3)}`,
    
    // Table tokens
    '--table-header-bg': hslToOKLCHCSSAlpha(theme.colors.muted, 0.5),
    '--table-header-text': hslToOKLCHCSS(theme.colors.foreground),
    '--table-row-bg': 'transparent',
    '--table-row-bg-hover': hslToOKLCHCSSAlpha(primary, 0.05),
    '--table-row-glow-hover': `inset 0 0 20px ${hslToOKLCHCSSAlpha(primary, 0.05)}`,
    '--table-border': hslToOKLCHCSSAlpha(theme.colors.border, 0.5),
    '--text-price': hslToOKLCHCSS(primary),
    '--typo-price-weight': '600',
    
    // Form tokens
    '--input-bg': hslToOKLCHCSSAlpha(theme.colors.background, 0.8),
    '--input-border': hslToOKLCHCSS(theme.colors.border),
    '--input-text': hslToOKLCHCSS(theme.colors.foreground),
    '--input-border-focus': hslToOKLCHCSS(primary),
    '--input-glow-focus': `0 0 0 3px ${hslToOKLCHCSSAlpha(primary, 0.2)}`,
    
    // Surface tokens
    '--surface-blur': `blur(${theme.surfaces.glassmorphism.blur}px)`,
    '--surface-bg': hslToOKLCHCSSAlpha(theme.surfaces.glassmorphism.color, theme.surfaces.glassmorphism.opacity),
    '--section-bg': hslToOKLCHCSSAlpha(theme.colors.background, 0.95),
    
    // Image tokens
    '--image-radius': '12px',
    '--image-shadow': `0 4px 12px ${hslToOKLCHCSSAlpha({ h: 0, s: 0, l: 0 }, 0.15)}`,
    '--image-shadow-gallery': `0 8px 24px ${hslToOKLCHCSSAlpha({ h: 0, s: 0, l: 0 }, 0.2)}`,
    
    // Overlay tokens
    '--overlay-bg': hslToOKLCHCSSAlpha({ h: 0, s: 0, l: 0 }, 0.6),
    '--overlay-blur': `blur(${theme.surfaces.glassmorphism.blur / 2}px)`,
    
    // Tab tokens
    '--tab-bg': hslToOKLCHCSSAlpha(theme.colors.muted, 0.3),
    '--tab-text': hslToOKLCHCSS(theme.colors.mutedForeground),
    '--tab-border': hslToOKLCHCSSAlpha(theme.colors.border, 0.3),
    
    // Accordion tokens
    '--accordion-bg': hslToOKLCHCSSAlpha(theme.colors.card, 0.5),
    '--accordion-border': hslToOKLCHCSSAlpha(theme.colors.border, 0.3),
    
    // Social tokens
    '--social-bg': hslToOKLCHCSSAlpha(theme.colors.muted, 0.5),
    '--social-icon': hslToOKLCHCSS(theme.colors.foreground),
    '--social-shadow': `0 2px 8px ${hslToOKLCHCSSAlpha({ h: 0, s: 0, l: 0 }, 0.1)}`,
    
    // Contact tokens
    '--card-bg-contact': hslToOKLCHCSSAlpha(theme.colors.card, 0.9),
    '--card-border-contact': hslToOKLCHCSS(theme.colors.border),
    '--icon-contact': hslToOKLCHCSS(primary),
    
    // Booking tokens
    '--card-bg-booking': hslToOKLCHCSSAlpha(theme.colors.card, 0.95),
    '--card-shadow-booking': generateShadowStackCSS(SHADOW_PRESETS.medical),
    '--card-radius-lg': '16px',
    '--slot-bg': hslToOKLCHCSSAlpha(theme.colors.muted, 0.3),
    '--slot-border': hslToOKLCHCSSAlpha(theme.colors.border, 0.5),
    '--slot-text': hslToOKLCHCSS(theme.colors.foreground),
    '--slot-bg-selected': hslToOKLCHCSSAlpha(primary, 0.15),
    '--slot-border-selected': hslToOKLCHCSS(primary),
    '--slot-glow-selected': `0 0 12px ${hslToOKLCHCSSAlpha(primary, 0.3)}`,
    
    // News tokens
    '--text-news-title': hslToOKLCHCSS(theme.typography.headingColor),
    
    // Photo tokens
    '--photo-glow': `0 0 20px ${hslToOKLCHCSSAlpha(primary, 0.15)}`,
    '--border-accent': hslToOKLCHCSSAlpha(primary, 0.3),
    
    // Soft variants
    '--card-bg-soft': hslToOKLCHCSSAlpha(theme.colors.card, 0.7),
    '--card-border-soft': hslToOKLCHCSSAlpha(theme.colors.border, 0.3),
    '--card-shadow-soft': `0 2px 8px ${hslToOKLCHCSSAlpha({ h: 0, s: 0, l: 0 }, 0.08)}`,
    
    // Typography weights
    '--typo-card-title-weight': '600',
    '--typo-hero-headline-size': '3.5rem',
    '--typo-section-headline-size': '2.5rem',
  };
}

// ─── CSS Custom Properties Injection ───────────────────────────────────────────

export function generateCSSVariablesString(theme: ThemeConfig): string {
  const globalTokens = generateGlobalTokens(theme);
  const extendedTokens = generateExtendedTokens(theme);
  const allTokens = { ...globalTokens, ...extendedTokens };
  
  const cssLines = Object.entries(allTokens)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join('\n');
  
  return `:root {\n${cssLines}\n}`;
}

export function injectCSSVariables(theme: ThemeConfig, target: Document | HTMLIFrameElement): void {
  const doc = target instanceof HTMLIFrameElement 
    ? target.contentDocument 
    : target;
    
  if (!doc) return;
  
  const styleId = 'amc-design-tokens';
  let styleEl = doc.getElementById(styleId) as HTMLStyleElement | null;
  
  if (!styleEl) {
    styleEl = doc.createElement('style');
    styleEl.id = styleId;
    doc.head.appendChild(styleEl);
  }
  
  styleEl.textContent = generateCSSVariablesString(theme);
}

// ─── Luxury Tone Application ───────────────────────────────────────────────────

export function applyLuxuryTone(theme: ThemeConfig, tone: LuxuryToneConfig): ThemeConfig {
  const { colorAdjustments, effectAdjustments } = tone;
  
  // Apply color adjustments to primary
  const adjustedPrimary: HSLColor = {
    h: (theme.colors.primary.h + colorAdjustments.primaryHueShift + 360) % 360,
    s: Math.max(0, Math.min(100, theme.colors.primary.s * colorAdjustments.saturationMultiplier)),
    l: Math.max(0, Math.min(100, theme.colors.primary.l + colorAdjustments.lightnessOffset)),
  };
  
  // Apply effect adjustments
  const adjustedGlass = {
    ...theme.surfaces.glassmorphism,
    blur: theme.surfaces.glassmorphism.blur * effectAdjustments.glassBlurMultiplier,
  };
  
  const adjustedBarrierShadow = {
    ...theme.components.cards.barrierShadow,
    blur: theme.components.cards.barrierShadow.blur * effectAdjustments.shadowIntensityMultiplier,
  };
  
  return {
    ...theme,
    colors: {
      ...theme.colors,
      primary: adjustedPrimary,
    },
    surfaces: {
      ...theme.surfaces,
      glassmorphism: adjustedGlass,
    },
    components: {
      ...theme.components,
      cards: {
        ...theme.components.cards,
        barrierShadow: adjustedBarrierShadow,
      },
    },
  };
}

// ─── Site Manifest Generation ──────────────────────────────────────────────────

export function generateSiteManifest(
  theme: ThemeConfig,
  pages: SiteManifest['pages'],
  version: string = '1.0.0',
): SiteManifest {
  const globalTokens = generateGlobalTokens(theme);
  const extendedTokens = generateExtendedTokens(theme);
  
  return {
    version,
    pages,
    globalTokens: { ...globalTokens, ...extendedTokens },
    lastUpdated: new Date().toISOString(),
  };
}

export function exportSiteManifestJSON(
  theme: ThemeConfig,
  pages: SiteManifest['pages'],
  version?: string,
): string {
  const manifest = generateSiteManifest(theme, pages, version);
  return JSON.stringify(manifest, null, 2);
}

// ─── BroadcastChannel Integration ──────────────────────────────────────────────

export const THEME_CHANNEL_NAME = 'amc-theme-orchestrator';

export interface ThemeOrchestratorMessage {
  type: 'TOKENS_UPDATE' | 'PAGE_NAVIGATE' | 'SECTION_FOCUS' | 'OBJECT_HIGHLIGHT' | 'HUD_UPDATE' | 'ELEMENT_CLICKED';
  payload: any;
  timestamp: number;
  source: 'editor' | 'preview';
}

export function createThemeBroadcastChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  return new BroadcastChannel(THEME_CHANNEL_NAME);
}

export function broadcastTokensUpdate(channel: BroadcastChannel | null, theme: ThemeConfig): void {
  if (!channel) return;
  
  const message: ThemeOrchestratorMessage = {
    type: 'TOKENS_UPDATE',
    payload: {
      tokens: { ...generateGlobalTokens(theme), ...generateExtendedTokens(theme) },
      cssString: generateCSSVariablesString(theme),
    },
    timestamp: Date.now(),
    source: 'editor',
  };
  
  channel.postMessage(message);
}

export function broadcastPageNavigate(channel: BroadcastChannel | null, pageId: string, route: string): void {
  if (!channel) return;
  
  const message: ThemeOrchestratorMessage = {
    type: 'PAGE_NAVIGATE',
    payload: { pageId, route },
    timestamp: Date.now(),
    source: 'editor',
  };
  
  channel.postMessage(message);
}

export function broadcastSectionFocus(channel: BroadcastChannel | null, pageId: string, sectionId: string, dataBp: string): void {
  if (!channel) return;
  
  const message: ThemeOrchestratorMessage = {
    type: 'SECTION_FOCUS',
    payload: { pageId, sectionId, dataBp },
    timestamp: Date.now(),
    source: 'editor',
  };
  
  channel.postMessage(message);
}

export interface ObjectHighlightMeta {
  objectName: string;
  objectDescription: string;
  sectionName: string;
  pageName: string;
  hasFont: boolean;
  hasTransform: boolean;
  hasEditableText: boolean;
  editableTextDefault?: string;
  fontRole?: string;
  colorCount: number;
  typoCount: number;
  spacingCount: number;
  effectCount: number;
  totalTokens: number;
}

export function broadcastObjectHighlight(
  channel: BroadcastChannel | null,
  objectId: string,
  cssTargets: string[],
  meta?: ObjectHighlightMeta,
): void {
  if (!channel) return;
  
  const message: ThemeOrchestratorMessage = {
    type: 'OBJECT_HIGHLIGHT',
    payload: { objectId, cssTargets, meta },
    timestamp: Date.now(),
    source: 'editor',
  };
  
  channel.postMessage(message);
}

export function broadcastHUDUpdate(channel: BroadcastChannel | null, values: Record<string, any>): void {
  if (!channel) return;
  
  const message: ThemeOrchestratorMessage = {
    type: 'HUD_UPDATE',
    payload: values,
    timestamp: Date.now(),
    source: 'editor',
  };
  
  channel.postMessage(message);
}
