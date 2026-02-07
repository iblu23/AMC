import { colord, extend } from 'colord';
import lchPlugin from 'colord/plugins/lch';
import a11yPlugin from 'colord/plugins/a11y';
import type { HSLColor, ContrastResult } from '@/types/theme';

extend([lchPlugin, a11yPlugin]);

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

export class VisualStylesEngine {
  /**
   * Convert HSL to colord instance for manipulation
   */
  static hslToColord(hsl: HSLColor) {
    return colord({ h: hsl.h, s: hsl.s, l: hsl.l, a: hsl.a ?? 1 });
  }

  /**
   * Convert colord instance back to HSLColor
   */
  static colordToHSL(color: ReturnType<typeof colord>): HSLColor {
    const hsl = color.toHsl();
    return { h: Math.round(hsl.h), s: Math.round(hsl.s), l: Math.round(hsl.l), a: hsl.a };
  }

  /**
   * Calculate WCAG 2.1 contrast ratio between two colors
   */
  static calculateContrast(foreground: HSLColor, background: HSLColor): ContrastResult {
    const fg = this.hslToColord(foreground);
    const bg = this.hslToColord(background);
    
    const ratio = fg.contrast(bg);
    
    return {
      ratio: Math.round(ratio * 100) / 100,
      aa: ratio >= 4.5,
      aaLarge: ratio >= 3,
      aaa: ratio >= 7,
      aaaLarge: ratio >= 4.5,
      level: ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA Large' : 'fail'
    };
  }

  /**
   * Convert HSL to OKLCH for better gradient rendering
   */
  static hslToOKLCH(hsl: HSLColor) {
    const color = this.hslToColord(hsl);
    const lch = color.toLch();
    return lch;
  }

  /**
   * Generate CSS gradient string from LinearGradientConfig
   */
  static generateLinearGradientCSS(gradient: LinearGradientConfig): string {
    const stops = gradient.stops
      .map(stop => {
        const { h, s, l, a } = stop.color;
        const alpha = a !== undefined ? a : 1;
        return `hsla(${h}, ${s}%, ${l}%, ${alpha}) ${stop.position}%`;
      })
      .join(', ');
    
    return `linear-gradient(${gradient.angle}deg, ${stops})`;
  }

  /**
   * Generate CSS gradient string from RadialGradientConfig
   */
  static generateRadialGradientCSS(gradient: RadialGradientConfig): string {
    const stops = gradient.stops
      .map(stop => {
        const { h, s, l, a } = stop.color;
        const alpha = a !== undefined ? a : 1;
        return `hsla(${h}, ${s}%, ${l}%, ${alpha}) ${stop.position}%`;
      })
      .join(', ');
    
    return `radial-gradient(${gradient.shape} at ${gradient.position.x}% ${gradient.position.y}%, ${stops})`;
  }

  /**
   * Generate multi-layered glow shadow with luxury constraints
   */
  static generateGlowShadow(glow: GlowEffect): string {
    if (!glow.enabled) return 'none';

    const { color, intensity, blur, spread } = glow;
    const constrainedSpread = Math.min(spread, 2);
    
    const innerEdge = `inset 0 0 0 1px hsla(${color.h}, ${color.s}%, 100%, 0.8)`;
    const outerDiffusion = `0 0 ${blur}px ${constrainedSpread}px hsla(${color.h}, ${color.s}%, ${color.l}%, ${intensity * 0.15})`;
    
    return `${innerEdge}, ${outerDiffusion}`;
  }

  /**
   * Generate elevation shadow (3D depth effect)
   */
  static generateElevationShadow(elevation: ElevationEffect): string {
    if (!elevation.enabled || elevation.level === 0) return 'none';

    const { level, color, intensity } = elevation;
    const { h, s, l } = color;
    
    const shadows: string[] = [];
    
    for (let i = 1; i <= level; i++) {
      const y = i * 2;
      const blur = i * 4;
      const opacity = intensity * (0.15 - (i * 0.02));
      shadows.push(`0 ${y}px ${blur}px hsla(${h}, ${s}%, ${l}%, ${opacity})`);
    }
    
    return shadows.join(', ');
  }

  /**
   * Generate complete box-shadow combining glow and elevation
   */
  static generateCompleteShadow(glow: GlowEffect, elevation: ElevationEffect): string {
    const glowShadow = this.generateGlowShadow(glow);
    const elevationShadow = this.generateElevationShadow(elevation);
    
    if (glowShadow === 'none' && elevationShadow === 'none') return 'none';
    if (glowShadow === 'none') return elevationShadow;
    if (elevationShadow === 'none') return glowShadow;
    
    return `${glowShadow}, ${elevationShadow}`;
  }

  /**
   * Generate complete CSS for object styling
   */
  static generateObjectStyleCSS(config: ObjectStyleConfig): Record<string, string> {
    const styles: Record<string, string> = {};

    if (config.fill.type === 'solid' && config.fill.solidColor) {
      const { h, s, l, a } = config.fill.solidColor;
      styles.background = `hsla(${h}, ${s}%, ${l}%, ${a ?? 1})`;
    } else if (config.fill.type === 'linear-gradient' && config.fill.linearGradient) {
      styles.background = this.generateLinearGradientCSS(config.fill.linearGradient);
    } else if (config.fill.type === 'radial-gradient' && config.fill.radialGradient) {
      styles.background = this.generateRadialGradientCSS(config.fill.radialGradient);
    }

    const shadow = this.generateCompleteShadow(config.glow, config.elevation);
    if (shadow !== 'none') {
      styles.boxShadow = shadow;
    }

    if (config.backdropBlur > 0) {
      styles.backdropFilter = `blur(${config.backdropBlur}px)`;
    }

    styles.borderRadius = `${config.borderRadius}px`;

    return styles;
  }

  /**
   * Adjust color brightness while maintaining hue
   */
  static adjustBrightness(color: HSLColor, factor: number): HSLColor {
    const c = this.hslToColord(color);
    const adjusted = c.lighten(factor);
    return this.colordToHSL(adjusted);
  }

  /**
   * Adjust color saturation
   */
  static adjustSaturation(color: HSLColor, factor: number): HSLColor {
    const c = this.hslToColord(color);
    const adjusted = c.saturate(factor);
    return this.colordToHSL(adjusted);
  }

  /**
   * Generate complementary color
   */
  static generateComplementary(color: HSLColor): HSLColor {
    return { ...color, h: (color.h + 180) % 360 };
  }

  /**
   * Generate analogous colors
   */
  static generateAnalogous(color: HSLColor, angle: number = 30): [HSLColor, HSLColor] {
    return [
      { ...color, h: (color.h + angle) % 360 },
      { ...color, h: (color.h - angle + 360) % 360 }
    ];
  }

  /**
   * Generate triadic colors
   */
  static generateTriadic(color: HSLColor): [HSLColor, HSLColor] {
    return [
      { ...color, h: (color.h + 120) % 360 },
      { ...color, h: (color.h + 240) % 360 }
    ];
  }

  /**
   * Ensure foreground color has sufficient contrast with background
   */
  static ensureReadableContrast(foreground: HSLColor, background: HSLColor, targetRatio: number = 4.5): HSLColor {
    const adjusted = { ...foreground };
    let iterations = 0;
    const maxIterations = 20;

    while (iterations < maxIterations) {
      const contrast = this.calculateContrast(adjusted, background);
      if (contrast.ratio >= targetRatio) break;

      if (background.l > 50) {
        adjusted.l = Math.max(0, adjusted.l - 5);
      } else {
        adjusted.l = Math.min(100, adjusted.l + 5);
      }
      iterations++;
    }

    return adjusted;
  }

  /**
   * Medical Aesthetics Color Palette Generator
   */
  static generateMedicalAestheticsPalette(baseHue: number = 30) {
    return {
      primary: { h: baseHue, s: 22, l: 63 },
      backgroundParchment: { h: baseHue, s: 15, l: 95 },
      foregroundTaupe: { h: baseHue, s: 25, l: 15 },
      muted: { h: baseHue, s: 10, l: 85 },
      glassBase: { h: 0, s: 0, l: 100, a: 0.5 },
    };
  }

  /**
   * Generate harmonious palette from a base color
   */
  static generateHarmoniousPalette(baseColor: HSLColor) {
    const [analogous1, analogous2] = this.generateAnalogous(baseColor);
    const complementary = this.generateComplementary(baseColor);
    const [triadic1, triadic2] = this.generateTriadic(baseColor);

    return {
      base: baseColor,
      analogous: [analogous1, analogous2],
      complementary,
      triadic: [triadic1, triadic2],
      lighter: this.adjustBrightness(baseColor, 0.2),
      darker: this.adjustBrightness(baseColor, -0.2),
    };
  }
}

export default VisualStylesEngine;
