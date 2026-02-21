import type { HSLColor, ContrastResult } from '@/types/theme';

// Convert HSL to RGB
export function hslToRgb(hsl: HSLColor): { r: number; g: number; b: number } {
  const h = hsl.h / 360;
  const s = hsl.s / 100;
  const l = hsl.l / 100;

  if (s === 0) {
    const val = Math.round(l * 255);
    return { r: val, g: val, b: val };
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;

  return {
    r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, h) * 255),
    b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  };
}

// Convert RGB to HSL
export function rgbToHsl(r: number, g: number, b: number): HSLColor {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

// Convert hex to HSL
export function hexToHsl(hex: string): HSLColor {
  hex = hex.replace('#', '');
  if (hex.length === 3) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return rgbToHsl(r, g, b);
}

// Convert HSL to hex
export function hslToHex(hsl: HSLColor): string {
  const { r, g, b } = hslToRgb(hsl);
  return '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

// Format HSL for CSS variable (without hsl() wrapper, matching existing format)
export function hslToCssVar(hsl: HSLColor): string {
  if (hsl.a !== undefined && hsl.a < 1) {
    return `${hsl.h} ${hsl.s}% ${hsl.l}% / ${hsl.a}`;
  }
  return `${hsl.h} ${hsl.s}% ${hsl.l}%`;
}

// Calculate relative luminance (WCAG 2.1)
export function relativeLuminance(hsl: HSLColor): number {
  const { r, g, b } = hslToRgb(hsl);
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const sRGB = c / 255;
    return sRGB <= 0.03928 ? sRGB / 12.92 : Math.pow((sRGB + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

// Calculate contrast ratio between two colors (WCAG 2.1)
export function contrastRatio(color1: HSLColor, color2: HSLColor): number {
  const l1 = relativeLuminance(color1);
  const l2 = relativeLuminance(color2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// Full WCAG contrast check
export function checkContrast(foreground: HSLColor, background: HSLColor): ContrastResult {
  const ratio = contrastRatio(foreground, background);
  const aa = ratio >= 4.5;
  const aaLarge = ratio >= 3;
  const aaa = ratio >= 7;
  const aaaLarge = ratio >= 4.5;

  let level: ContrastResult['level'] = 'fail';
  if (aaa) level = 'AAA';
  else if (aa) level = 'AA';
  else if (aaLarge) level = 'AA Large';

  return { ratio: Math.round(ratio * 100) / 100, aa, aaLarge, aaa, aaaLarge, level };
}

// Suggest a better foreground color for accessibility
export function suggestAccessibleColor(
  background: HSLColor,
  targetRatio: number = 4.5
): HSLColor {
  const bgLum = relativeLuminance(background);

  // Try white first
  const whiteLum = 1;
  const whiteRatio = (whiteLum + 0.05) / (bgLum + 0.05);
  if (whiteRatio >= targetRatio) {
    return { h: 0, s: 0, l: 100 };
  }

  // Try black
  const blackLum = 0;
  const blackRatio = (bgLum + 0.05) / (blackLum + 0.05);
  if (blackRatio >= targetRatio) {
    return { h: 0, s: 0, l: 0 };
  }

  // Find optimal lightness
  return bgLum > 0.179 ? { h: 0, s: 0, l: 0 } : { h: 0, s: 0, l: 100 };
}
