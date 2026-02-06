import type { ThemeConfig, HSLColor } from '@/types/theme';
import { hslToHex, hslToRgb } from '@/utils/themeContrast';

export function hslStr(c: HSLColor): string {
  if (c.a !== undefined && c.a < 1) {
    return `hsla(${c.h}, ${c.s}%, ${c.l}%, ${c.a})`;
  }
  return `hsl(${c.h}, ${c.s}%, ${c.l}%)`;
}

export function hslStrAlpha(c: HSLColor, alpha: number): string {
  return `hsla(${c.h}, ${c.s}%, ${c.l}%, ${alpha})`;
}

export function buildBackgroundCSS(theme: ThemeConfig): React.CSSProperties {
  const fx = theme.backgroundEffects;
  switch (fx.type) {
    case 'solid':
      return { background: fx.solidColor ? hslStr(fx.solidColor) : hslStr(theme.surfaces.baseLayer.color) };
    case 'linear-gradient':
      if (fx.linearGradient) {
        const stops = fx.linearGradient.stops
          .map((s) => `${hslStr(s.color)} ${s.position}%`)
          .join(', ');
        return { background: `linear-gradient(${fx.linearGradient.angle}deg, ${stops})` };
      }
      return {};
    case 'radial-gradient':
      if (fx.radialGradient) {
        const stops = fx.radialGradient.stops
          .map((s) => `${hslStr(s.color)} ${s.position}%`)
          .join(', ');
        return {
          background: `radial-gradient(${fx.radialGradient.shape} at ${fx.radialGradient.position.x}% ${fx.radialGradient.position.y}%, ${stops})`,
        };
      }
      return {};
    case 'mesh-gradient':
      if (fx.meshGradient) {
        const gradients = fx.meshGradient.stops
          .map(
            (s) =>
              `radial-gradient(circle at ${s.position.x}% ${s.position.y}%, ${hslStrAlpha(s.color, 0.8)} 0%, transparent 50%)`
          )
          .join(', ');
        return { background: gradients, backgroundColor: hslStr(theme.surfaces.baseLayer.color) };
      }
      return {};
    default:
      return { background: hslStr(theme.surfaces.baseLayer.color) };
  }
}

export function buildSvgPatternStyle(theme: ThemeConfig): React.CSSProperties | null {
  const fx = theme.backgroundEffects;
  if (fx.type !== 'svg-pattern' || !fx.svgPattern) return null;

  const hex = hslToHex(fx.svgPattern.color);
  const opacity = fx.svgPattern.opacity;
  const scale = fx.svgPattern.scale;
  const size = Math.round(20 * scale);

  const patterns: Record<string, string> = {
    dots: `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 8}" fill="${hex}" opacity="${opacity}"/>`,
    grid: `<path d="M ${size} 0 L 0 0 0 ${size}" fill="none" stroke="${hex}" stroke-width="0.5" opacity="${opacity}"/>`,
    diagonal: `<path d="M 0 ${size} L ${size} 0" fill="none" stroke="${hex}" stroke-width="0.5" opacity="${opacity}"/>`,
    hexagons: `<polygon points="${size * 0.5},0 ${size},${size * 0.25} ${size},${size * 0.75} ${size * 0.5},${size} 0,${size * 0.75} 0,${size * 0.25}" fill="none" stroke="${hex}" stroke-width="0.5" opacity="${opacity}"/>`,
    waves: `<path d="M 0 ${size / 2} Q ${size / 4} 0, ${size / 2} ${size / 2} T ${size} ${size / 2}" fill="none" stroke="${hex}" stroke-width="0.5" opacity="${opacity}"/>`,
    crosses: `<path d="M ${size / 2} ${size * 0.25} V ${size * 0.75} M ${size * 0.25} ${size / 2} H ${size * 0.75}" fill="none" stroke="${hex}" stroke-width="0.5" opacity="${opacity}"/>`,
  };

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${patterns[fx.svgPattern.pattern] || ''}</svg>`;
  const encoded = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

  return { backgroundImage: encoded, backgroundRepeat: 'repeat' as const };
}

export function buildNoiseStyle(theme: ThemeConfig): React.CSSProperties | null {
  const fx = theme.backgroundEffects;
  if (fx.type !== 'noise' || !fx.noise) return null;

  return {
    opacity: fx.noise.opacity,
    backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='${0.65 / fx.noise.scale}' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
    backgroundSize: `${Math.round(256 * fx.noise.scale)}px`,
    animation: fx.noise.animated ? 'noiseShift 0.5s steps(5) infinite' : undefined,
  };
}

export function getBarrierStyle(theme: ThemeConfig): React.CSSProperties {
  if (!theme.typography.barrierEffect.enabled) return {};
  const b = theme.typography.barrierEffect;
  const hex = hslToHex(b.color);
  const i = b.intensity;

  switch (b.type) {
    case 'shadow':
      return { textShadow: `0 2px ${4 * i}px ${hex}` };
    case 'outline':
      return {
        textShadow: `1px 1px 0 ${hex}, -1px -1px 0 ${hex}, 1px -1px 0 ${hex}, -1px 1px 0 ${hex}`,
      };
    case 'glow':
      return { textShadow: `0 0 ${12 * i}px ${hex}, 0 0 ${24 * i}px ${hslStrAlpha(b.color, i * 0.5)}` };
    default:
      return {};
  }
}

export function getCardShadow(theme: ThemeConfig): string {
  const cs = theme.components.cards.barrierShadow;
  if (!cs.enabled) return '0 4px 6px -1px rgba(0,0,0,0.1)';
  const rgb = hslToRgb(cs.color);
  return `0 10px ${cs.blur}px ${cs.spread}px rgba(${rgb.r},${rgb.g},${rgb.b},0.4)`;
}

export function getGlassStyle(theme: ThemeConfig): React.CSSProperties {
  return {
    backgroundColor: hslStrAlpha(theme.surfaces.glassmorphism.color, theme.surfaces.glassmorphism.opacity),
    backdropFilter: `blur(${theme.surfaces.glassmorphism.blur}px) saturate(${theme.surfaces.glassmorphism.saturation})`,
    WebkitBackdropFilter: `blur(${theme.surfaces.glassmorphism.blur}px) saturate(${theme.surfaces.glassmorphism.saturation})`,
    borderColor: `rgba(255,255,255,${theme.surfaces.glassmorphism.borderOpacity})`,
  };
}

export function getElevatedStyle(theme: ThemeConfig): React.CSSProperties {
  return {
    backgroundColor: hslStrAlpha(theme.surfaces.elevatedPanel.color, theme.surfaces.elevatedPanel.opacity),
    backdropFilter: `blur(${theme.surfaces.elevatedPanel.blur}px)`,
    WebkitBackdropFilter: `blur(${theme.surfaces.elevatedPanel.blur}px)`,
    boxShadow: `0 ${theme.surfaces.elevatedPanel.elevation * 4}px ${theme.surfaces.elevatedPanel.elevation * 12}px rgba(0,0,0,${0.05 + theme.surfaces.elevatedPanel.elevation * 0.03})`,
  };
}

export function getNavStyle(theme: ThemeConfig): React.CSSProperties {
  const navBorderGlow = theme.components.navbar.borderGlow
    ? `0 1px 12px ${hslStrAlpha(theme.components.navbar.borderGlowColor, 0.5)}`
    : undefined;
  return {
    backgroundColor: hslStrAlpha(theme.components.navbar.background, theme.components.navbar.backgroundOpacity),
    backdropFilter: `blur(${theme.components.navbar.blur}px)`,
    WebkitBackdropFilter: `blur(${theme.components.navbar.blur}px)`,
    color: hslStr(theme.components.navbar.text),
    borderColor: hslStr(theme.components.navbar.borderColor),
    boxShadow: navBorderGlow,
  };
}

export function getCardStyle(theme: ThemeConfig): React.CSSProperties {
  const cardBorderGlow = theme.components.cards.borderGlow
    ? `0 0 12px ${hslStrAlpha(theme.components.cards.borderGlowColor, 0.4)}`
    : undefined;
  return {
    backgroundColor: hslStrAlpha(theme.components.cards.background, theme.components.cards.backgroundOpacity),
    color: hslStr(theme.components.cards.text),
    borderColor: hslStr(theme.components.cards.borderColor),
    boxShadow: [getCardShadow(theme), cardBorderGlow].filter(Boolean).join(', '),
    backdropFilter: `blur(${theme.surfaces.glassmorphism.blur}px) saturate(${theme.surfaces.glassmorphism.saturation})`,
    WebkitBackdropFilter: `blur(${theme.surfaces.glassmorphism.blur}px) saturate(${theme.surfaces.glassmorphism.saturation})`,
  };
}

export function getFooterStyle(theme: ThemeConfig): React.CSSProperties {
  return {
    backgroundColor: hslStrAlpha(theme.components.footer.background, theme.components.footer.backgroundOpacity),
    color: hslStr(theme.components.footer.text),
    borderColor: hslStr(theme.components.footer.borderColor),
  };
}

export const BLUEPRINT_CSS = `
  .blueprint-mode * {
    outline: 1px solid rgba(59, 130, 246, 0.35) !important;
    outline-offset: -1px;
  }
  .blueprint-mode *:hover {
    outline-color: rgba(59, 130, 246, 0.7) !important;
    background-color: rgba(59, 130, 246, 0.04) !important;
  }
  .blueprint-mode [data-bp]::before {
    content: attr(data-bp);
    position: absolute;
    top: 0;
    left: 0;
    font-size: 8px;
    font-family: monospace;
    background: rgba(59, 130, 246, 0.85);
    color: white;
    padding: 0px 3px;
    border-radius: 0 0 3px 0;
    z-index: 999;
    pointer-events: none;
    line-height: 14px;
  }
  .blueprint-mode section,
  .blueprint-mode nav,
  .blueprint-mode footer,
  .blueprint-mode header,
  .blueprint-mode aside {
    position: relative;
  }
  .blueprint-mode .bp-padding {
    box-shadow: inset 0 0 0 2px rgba(34, 197, 94, 0.25) !important;
  }
  .blueprint-mode .bp-margin {
    box-shadow: 0 0 0 2px rgba(249, 115, 22, 0.25) !important;
  }
`;
