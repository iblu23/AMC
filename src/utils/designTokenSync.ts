/**
 * Unified Design Token Synchronization System
 * 
 * Provides:
 * 1. HSL ↔ OKLCH bidirectional conversion (proper math, not simplified)
 * 2. Global Token Mapping: Primary color → glowColor, colorDark auto-sync
 * 3. Auto-Accessibility: Light bg → force DEEP_EBONY_TAUPE text for WCAG
 * 4. Context-Aware Spacing: Base padding linked to section registry
 * 5. Tailwind JIT token export
 */

import type { HSLColor, ThemeConfig } from '@/types/theme';
import { hslToRgb, contrastRatio } from '@/utils/themeContrast';

// ─── OKLCH Types ───────────────────────────────────────────────────────────────

export interface OKLCHColor {
  l: number; // Lightness 0-1
  c: number; // Chroma 0-0.4
  h: number; // Hue 0-360
  a?: number; // Alpha 0-1
}

// ─── Deep Ebony-Taupe: WCAG fallback for luxury medical aesthetics ─────────

export const DEEP_EBONY_TAUPE: HSLColor = { h: 30, s: 25, l: 15 };

// ─── HSL ↔ OKLCH Conversion (proper OKLab intermediary) ────────────────────

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

function hslToLinearRGB(hsl: HSLColor): [number, number, number] {
  const { r, g, b } = hslToRgb(hsl);
  return [srgbToLinear(r / 255), srgbToLinear(g / 255), srgbToLinear(b / 255)];
}

function linearRGBToOKLab(r: number, g: number, b: number): [number, number, number] {
  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  return [
    0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
    1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
    0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_,
  ];
}

function okLabToLinearRGB(L: number, a: number, b: number): [number, number, number] {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  return [
    Math.max(0, Math.min(1, +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)),
    Math.max(0, Math.min(1, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)),
    Math.max(0, Math.min(1, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)),
  ];
}

export function hslToOKLCH(hsl: HSLColor): OKLCHColor {
  const [r, g, b] = hslToLinearRGB(hsl);
  const [L, a, bVal] = linearRGBToOKLab(r, g, b);
  const c = Math.sqrt(a * a + bVal * bVal);
  let h = (Math.atan2(bVal, a) * 180) / Math.PI;
  if (h < 0) h += 360;

  return {
    l: Math.max(0, Math.min(1, L)),
    c: Math.max(0, Math.min(0.4, c)),
    h: Math.max(0, Math.min(360, h)),
    a: hsl.a,
  };
}

export function oklchToHSL(oklch: OKLCHColor): HSLColor {
  const hRad = (oklch.h * Math.PI) / 180;
  const a = oklch.c * Math.cos(hRad);
  const b = oklch.c * Math.sin(hRad);
  const [lr, lg, lb] = okLabToLinearRGB(oklch.l, a, b);

  const sr = linearToSrgb(lr);
  const sg = linearToSrgb(lg);
  const sb = linearToSrgb(lb);

  // sRGB → HSL
  const max = Math.max(sr, sg, sb);
  const min = Math.min(sr, sg, sb);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case sr:
        h = ((sg - sb) / d + (sg < sb ? 6 : 0)) / 6;
        break;
      case sg:
        h = ((sb - sr) / d + 2) / 6;
        break;
      case sb:
        h = ((sr - sg) / d + 4) / 6;
        break;
    }
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
    a: oklch.a,
  };
}

export function oklchToCSS(color: OKLCHColor): string {
  const l = (color.l * 100).toFixed(1);
  const c = color.c.toFixed(3);
  const h = color.h.toFixed(1);
  const a = color.a !== undefined && color.a < 1 ? ` / ${(color.a * 100).toFixed(0)}%` : '';
  return `oklch(${l}% ${c} ${h}${a})`;
}

// ─── Global Token Mapping ──────────────────────────────────────────────────────
// When Primary changes, auto-derive dependent tokens across the manifest.

export interface TokenSyncResult {
  glassmorphismGlowColor: OKLCHColor;
  premiumColorDark: HSLColor;
  premiumColorLight: HSLColor;
  premiumColorWarm: HSLColor;
  focusRingColor: HSLColor;
  cardBorderGlowColor: HSLColor;
  navbarBorderGlowColor: HSLColor;
}

export function deriveTokensFromPrimary(primary: HSLColor): TokenSyncResult {
  const oklch = hslToOKLCH(primary);

  // Glow color: same hue, high lightness, moderate chroma, low alpha
  const glassmorphismGlowColor: OKLCHColor = {
    l: 0.9,
    c: Math.min(0.15, oklch.c * 1.5),
    h: oklch.h,
    a: 0.3,
  };

  // Premium dark: same hue family, very low lightness
  const premiumColorDark: HSLColor = {
    h: primary.h,
    s: Math.max(10, Math.min(25, primary.s - 10)),
    l: Math.max(12, Math.min(28, 20)),
  };

  // Premium light: same hue family, very high lightness
  const premiumColorLight: HSLColor = {
    h: primary.h,
    s: Math.max(8, Math.min(22, primary.s - 15)),
    l: Math.max(88, Math.min(96, 92)),
  };

  // Premium warm: shifted hue toward warm spectrum
  const warmHue = primary.h < 60 ? primary.h + 10 : primary.h > 300 ? primary.h - 30 : 40;
  const premiumColorWarm: HSLColor = {
    h: warmHue,
    s: Math.max(25, Math.min(45, primary.s)),
    l: Math.max(60, Math.min(78, 70)),
  };

  // Focus ring: lighter version of primary
  const focusRingColor: HSLColor = {
    h: primary.h,
    s: Math.max(25, Math.min(45, primary.s)),
    l: Math.max(60, Math.min(78, primary.l + 15)),
  };

  // Card/Navbar border glow: very light tint of primary
  const borderGlowBase: HSLColor = {
    h: primary.h,
    s: Math.max(15, Math.min(30, primary.s - 5)),
    l: Math.max(72, Math.min(88, 80)),
  };

  return {
    glassmorphismGlowColor,
    premiumColorDark,
    premiumColorLight,
    premiumColorWarm,
    focusRingColor,
    cardBorderGlowColor: borderGlowBase,
    navbarBorderGlowColor: { ...borderGlowBase, l: borderGlowBase.l + 3 },
  };
}

// Apply derived tokens to a ThemeConfig (mutates a clone)
export function applyGlobalTokenSync(theme: ThemeConfig): ThemeConfig {
  const derived = deriveTokensFromPrimary(theme.colors.primary);

  return {
    ...theme,
    premiumBackground: {
      ...theme.premiumBackground,
      colorDark: derived.premiumColorDark,
      colorLight: derived.premiumColorLight,
      colorWarm: derived.premiumColorWarm,
    },
    stateful: {
      ...theme.stateful,
      focus: {
        ...theme.stateful.focus,
        ringColor: derived.focusRingColor,
      },
    },
    components: {
      ...theme.components,
      cards: {
        ...theme.components.cards,
        borderGlowColor: derived.cardBorderGlowColor,
      },
      navbar: {
        ...theme.components.navbar,
        borderGlowColor: derived.navbarBorderGlowColor,
      },
    },
  };
}

// ─── Auto-Accessibility Sync ───────────────────────────────────────────────────
// When background is light, force text toward DEEP_EBONY_TAUPE for WCAG AA.

export function enforceWCAGCompliance(theme: ThemeConfig): ThemeConfig {
  const bgLightness = theme.colors.background.l;
  const isLightBg = bgLightness > 55;

  if (!isLightBg) return theme;

  const ensureContrast = (fg: HSLColor, bg: HSLColor, minRatio = 4.5): HSLColor => {
    const ratio = contrastRatio(fg, bg);
    if (ratio >= minRatio) return fg;

    // Interpolate toward DEEP_EBONY_TAUPE
    let adjusted = { ...fg };
    for (let i = 0; i < 25; i++) {
      const currentRatio = contrastRatio(adjusted, bg);
      if (currentRatio >= minRatio) break;
      adjusted = {
        h: Math.round(adjusted.h + (DEEP_EBONY_TAUPE.h - adjusted.h) * 0.12),
        s: Math.round(adjusted.s + (DEEP_EBONY_TAUPE.s - adjusted.s) * 0.12),
        l: Math.max(10, Math.round(adjusted.l - 4)),
      };
    }
    return adjusted;
  };

  return {
    ...theme,
    typography: {
      ...theme.typography,
      headingColor: ensureContrast(theme.typography.headingColor, theme.colors.background),
      bodyColor: ensureContrast(theme.typography.bodyColor, theme.colors.background),
    },
    colors: {
      ...theme.colors,
      foreground: ensureContrast(theme.colors.foreground, theme.colors.background),
      cardForeground: ensureContrast(theme.colors.cardForeground, theme.colors.card),
    },
  };
}

// ─── Context-Aware Spacing ─────────────────────────────────────────────────────
// Link base padding to section padding for unified white-space scaling.

export interface SpacingTokens {
  basePadding: number;
  sectionGap: number;
  cardBorderRadius: number;
  glowIntensity: number;
}

export const DEFAULT_SPACING: SpacingTokens = {
  basePadding: 16,
  sectionGap: 32,
  cardBorderRadius: 12,
  glowIntensity: 0.5,
};

export function deriveSpacingScale(basePadding: number): {
  sectionPaddingCompact: number;
  sectionPaddingNormal: number;
  sectionPaddingSpacious: number;
  columnGap: number;
} {
  return {
    sectionPaddingCompact: basePadding * 2,
    sectionPaddingNormal: basePadding * 4,
    sectionPaddingSpacious: basePadding * 6,
    columnGap: basePadding,
  };
}

// ─── Dynamic Style Resolver ────────────────────────────────────────────────────
// Replaces hardcoded getCardStyle/getGlassStyle with manifest-driven resolution.

function hslStr(c: HSLColor): string {
  if (c.a !== undefined && c.a < 1) {
    return `hsla(${c.h}, ${c.s}%, ${c.l}%, ${c.a})`;
  }
  return `hsl(${c.h}, ${c.s}%, ${c.l}%)`;
}

function hslStrAlpha(c: HSLColor, alpha: number): string {
  return `hsla(${c.h}, ${c.s}%, ${c.l}%, ${alpha})`;
}

export function resolveCardStyle(theme: ThemeConfig, spacing: SpacingTokens): React.CSSProperties {
  const cards = theme.components.cards;
  const glass = theme.surfaces.glassmorphism;
  const rgb = hslToRgb(cards.barrierShadow.color);

  const barrierShadow = cards.barrierShadow.enabled
    ? `0 10px ${cards.barrierShadow.blur}px ${cards.barrierShadow.spread}px rgba(${rgb.r},${rgb.g},${rgb.b},0.4)`
    : '0 4px 6px -1px rgba(0,0,0,0.1)';

  const borderGlow = cards.borderGlow
    ? `0 0 12px ${hslStrAlpha(cards.borderGlowColor, 0.4)}`
    : undefined;

  return {
    backgroundColor: hslStrAlpha(cards.background, cards.backgroundOpacity),
    color: hslStr(cards.text),
    borderColor: hslStr(cards.borderColor),
    borderRadius: `${spacing.cardBorderRadius}px`,
    boxShadow: [barrierShadow, borderGlow].filter(Boolean).join(', '),
    backdropFilter: `blur(${glass.blur}px) saturate(${glass.saturation})`,
    WebkitBackdropFilter: `blur(${glass.blur}px) saturate(${glass.saturation})`,
  };
}

export function resolveGlassStyle(theme: ThemeConfig): React.CSSProperties {
  const glass = theme.surfaces.glassmorphism;
  return {
    backgroundColor: hslStrAlpha(glass.color, glass.opacity),
    backdropFilter: `blur(${glass.blur}px) saturate(${glass.saturation})`,
    WebkitBackdropFilter: `blur(${glass.blur}px) saturate(${glass.saturation})`,
    borderColor: `rgba(255,255,255,${glass.borderOpacity})`,
  };
}

export function resolveNavStyle(theme: ThemeConfig): React.CSSProperties {
  const nav = theme.components.navbar;
  const navBorderGlow = nav.borderGlow
    ? `0 1px 12px ${hslStrAlpha(nav.borderGlowColor, 0.5)}`
    : undefined;
  return {
    backgroundColor: hslStrAlpha(nav.background, nav.backgroundOpacity),
    backdropFilter: `blur(${nav.blur}px)`,
    WebkitBackdropFilter: `blur(${nav.blur}px)`,
    color: hslStr(nav.text),
    borderColor: hslStr(nav.borderColor),
    boxShadow: navBorderGlow,
  };
}

export function resolveFooterStyle(theme: ThemeConfig): React.CSSProperties {
  const footer = theme.components.footer;
  return {
    backgroundColor: hslStrAlpha(footer.background, footer.backgroundOpacity),
    color: hslStr(footer.text),
    borderColor: hslStr(footer.borderColor),
  };
}

export function resolveElevatedStyle(theme: ThemeConfig): React.CSSProperties {
  const ep = theme.surfaces.elevatedPanel;
  return {
    backgroundColor: hslStrAlpha(ep.color, ep.opacity),
    backdropFilter: `blur(${ep.blur}px)`,
    WebkitBackdropFilter: `blur(${ep.blur}px)`,
    boxShadow: `0 ${ep.elevation * 4}px ${ep.elevation * 12}px rgba(0,0,0,${0.05 + ep.elevation * 0.03})`,
  };
}

// ─── Tailwind JIT Token Export ──────────────────────────────────────────────────

export function generateTailwindExtensionInline(theme: ThemeConfig, hslToHex: (c: HSLColor) => string): string {
  const colors: Record<string, string> = {
    primary: hslToHex(theme.colors.primary),
    'primary-foreground': hslToHex(theme.colors.primaryForeground),
    secondary: hslToHex(theme.colors.secondary),
    'secondary-foreground': hslToHex(theme.colors.secondaryForeground),
    accent: hslToHex(theme.colors.accent),
    'accent-foreground': hslToHex(theme.colors.accentForeground),
    warm: hslToHex(theme.colors.warm),
    'warm-foreground': hslToHex(theme.colors.warmForeground),
    muted: hslToHex(theme.colors.muted),
    'muted-foreground': hslToHex(theme.colors.mutedForeground),
    background: hslToHex(theme.colors.background),
    foreground: hslToHex(theme.colors.foreground),
    border: hslToHex(theme.colors.border),
    card: hslToHex(theme.colors.card),
    'card-foreground': hslToHex(theme.colors.cardForeground),
    success: hslToHex(theme.semantic.success),
    warning: hslToHex(theme.semantic.warning),
    error: hslToHex(theme.semantic.error),
    info: hslToHex(theme.semantic.info),
    'premium-dark': hslToHex(theme.premiumBackground.colorDark),
    'premium-light': hslToHex(theme.premiumBackground.colorLight),
    'premium-warm': hslToHex(theme.premiumBackground.colorWarm),
  };

  const lines = [
    '// Auto-generated by AMC Unified Design Token System',
    `// Theme: ${theme.name} | Version: ${theme.version}`,
    `// Generated: ${new Date().toISOString()}`,
    '',
    'module.exports = {',
    '  theme: {',
    '    extend: {',
    '      colors: {',
    ...Object.entries(colors).map(([k, v]) => `        '${k}': '${v}',`),
    '      },',
    '      backdropBlur: {',
    `        glass: '${theme.surfaces.glassmorphism.blur}px',`,
    `        elevated: '${theme.surfaces.elevatedPanel.blur}px',`,
    `        navbar: '${theme.components.navbar.blur}px',`,
    '      },',
    '      borderRadius: {',
    '        card: \'12px\',',
    '      },',
    '      boxShadow: {',
    `        'card-barrier': '0 10px ${theme.components.cards.barrierShadow.blur}px ${theme.components.cards.barrierShadow.spread}px rgba(0,0,0,0.4)',`,
    '      },',
    '    },',
    '  },',
    '};',
  ];

  return lines.join('\n');
}
