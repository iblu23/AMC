import { useMemo } from 'react';
import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import { hslToHex, hslToRgb } from '@/utils/themeContrast';
import type { ThemeConfig, HSLColor } from '@/types/theme';
import {
  Menu,
  Search,
  Bell,
  User,
  Heart,
  Star,
  ArrowRight,
  Mail,
  Phone,
  MapPin,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Info,
} from 'lucide-react';

function hslStr(c: HSLColor): string {
  if (c.a !== undefined && c.a < 1) {
    return `hsla(${c.h}, ${c.s}%, ${c.l}%, ${c.a})`;
  }
  return `hsl(${c.h}, ${c.s}%, ${c.l}%)`;
}

function hslStrAlpha(c: HSLColor, alpha: number): string {
  return `hsla(${c.h}, ${c.s}%, ${c.l}%, ${alpha})`;
}

function buildBackgroundCSS(theme: ThemeConfig): React.CSSProperties {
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

function buildSvgPattern(theme: ThemeConfig): React.ReactNode | null {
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

  return (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{ backgroundImage: encoded, backgroundRepeat: 'repeat' }}
    />
  );
}

function buildNoiseOverlay(theme: ThemeConfig): React.ReactNode | null {
  const fx = theme.backgroundEffects;
  if (fx.type !== 'noise' || !fx.noise) return null;

  return (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        opacity: fx.noise.opacity,
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='${0.65 / fx.noise.scale}' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        backgroundSize: `${Math.round(256 * fx.noise.scale)}px`,
        animation: fx.noise.animated ? 'noiseShift 0.5s steps(5) infinite' : undefined,
      }}
    />
  );
}

function getBarrierStyle(theme: ThemeConfig): React.CSSProperties {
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

function getCardShadow(theme: ThemeConfig): string {
  const cs = theme.components.cards.barrierShadow;
  if (!cs.enabled) return '0 4px 6px -1px rgba(0,0,0,0.1)';
  const rgb = hslToRgb(cs.color);
  return `0 10px ${cs.blur}px ${cs.spread}px rgba(${rgb.r},${rgb.g},${rgb.b},0.4)`;
}

export default function LivePreview() {
  const { theme } = useThemeConfig();

  const bgStyle = useMemo(() => buildBackgroundCSS(theme), [theme]);
  const barrierStyle = useMemo(() => getBarrierStyle(theme), [theme]);
  const cardShadow = useMemo(() => getCardShadow(theme), [theme]);
  const svgOverlay = useMemo(() => buildSvgPattern(theme), [theme]);
  const noiseOverlay = useMemo(() => buildNoiseOverlay(theme), [theme]);

  const navBorderGlow = theme.components.navbar.borderGlow
    ? `0 1px 12px ${hslStrAlpha(theme.components.navbar.borderGlowColor, 0.5)}`
    : undefined;

  const cardBorderGlow = theme.components.cards.borderGlow
    ? `0 0 12px ${hslStrAlpha(theme.components.cards.borderGlowColor, 0.4)}`
    : undefined;

  return (
    <div className="h-full flex flex-col overflow-hidden rounded-xl border border-gray-700/50">
      {/* Noise animation keyframe */}
      <style>{'@keyframes noiseShift { 0% { transform: translate(0,0); } 20% { transform: translate(-2%,1%); } 40% { transform: translate(1%,-2%); } 60% { transform: translate(-1%,2%); } 80% { transform: translate(2%,-1%); } 100% { transform: translate(0,0); } }'}</style>

      {/* Preview container */}
      <div className="flex-1 overflow-y-auto relative" style={bgStyle}>
        {svgOverlay}
        {noiseOverlay}

        {/* ── Navbar ── */}
        <nav
          className="sticky top-0 z-20 border-b px-4 py-3 flex items-center gap-3"
          style={{
            backgroundColor: hslStrAlpha(theme.components.navbar.background, theme.components.navbar.backgroundOpacity),
            backdropFilter: `blur(${theme.components.navbar.blur}px)`,
            WebkitBackdropFilter: `blur(${theme.components.navbar.blur}px)`,
            color: hslStr(theme.components.navbar.text),
            borderColor: hslStr(theme.components.navbar.borderColor),
            boxShadow: navBorderGlow,
          }}
        >
          <Menu className="w-4 h-4" />
          <span className="text-sm font-bold flex-1" style={barrierStyle}>
            Art Medical Center
          </span>
          <Search className="w-4 h-4 opacity-60" />
          <Bell className="w-4 h-4 opacity-60" />
          <div
            className="w-6 h-6 rounded-full flex items-center justify-center"
            style={{ backgroundColor: hslStr(theme.colors.primary) }}
          >
            <User className="w-3 h-3" style={{ color: hslStr(theme.colors.primaryForeground) }} />
          </div>
        </nav>

        {/* ── Hero ── */}
        <section className="px-6 py-10 text-center relative z-10">
          <h1
            className="text-2xl font-bold mb-2"
            style={{ color: hslStr(theme.typography.headingColor), ...barrierStyle }}
          >
            Welcome to Our Center
          </h1>
          <p
            className="text-sm mb-5 max-w-md mx-auto"
            style={{ color: hslStr(theme.typography.bodyColor) }}
          >
            Experience premium aesthetic medicine with cutting-edge technology and expert care.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              className="px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-transform hover:scale-105"
              style={{
                backgroundColor: hslStr(theme.colors.primary),
                color: hslStr(theme.colors.primaryForeground),
                boxShadow: `0 4px 14px ${hslStrAlpha(theme.colors.primary, 0.4)}`,
              }}
            >
              Book Now <ArrowRight className="w-3 h-3" />
            </button>
            <button
              className="px-4 py-2 rounded-lg text-xs font-bold border transition-transform hover:scale-105"
              style={{
                backgroundColor: hslStrAlpha(theme.colors.secondary, 0.5),
                color: hslStr(theme.colors.secondaryForeground),
                borderColor: hslStr(theme.colors.border),
              }}
            >
              Learn More
            </button>
          </div>
        </section>

        {/* ── Cards ── */}
        <section className="px-6 pb-6 relative z-10">
          <h2
            className="text-lg font-bold mb-4"
            style={{ color: hslStr(theme.typography.headingColor), ...barrierStyle }}
          >
            Our Services
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: <Heart className="w-4 h-4" />, title: 'Aesthetic Medicine', desc: 'Premium treatments' },
              { icon: <Star className="w-4 h-4" />, title: 'Dermatology', desc: 'Expert skin care' },
            ].map((card, i) => (
              <div
                key={i}
                className="rounded-xl p-4 border transition-transform hover:scale-[1.02]"
                style={{
                  backgroundColor: hslStrAlpha(
                    theme.components.cards.background,
                    theme.components.cards.backgroundOpacity
                  ),
                  color: hslStr(theme.components.cards.text),
                  borderColor: hslStr(theme.components.cards.borderColor),
                  boxShadow: [cardShadow, cardBorderGlow].filter(Boolean).join(', '),
                  backdropFilter: `blur(${theme.surfaces.glassmorphism.blur}px) saturate(${theme.surfaces.glassmorphism.saturation})`,
                  WebkitBackdropFilter: `blur(${theme.surfaces.glassmorphism.blur}px) saturate(${theme.surfaces.glassmorphism.saturation})`,
                }}
              >
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center mb-2"
                  style={{
                    backgroundColor: hslStrAlpha(theme.colors.primary, 0.15),
                    color: hslStr(theme.colors.primary),
                  }}
                >
                  {card.icon}
                </div>
                <h3 className="text-xs font-bold mb-1" style={barrierStyle}>
                  {card.title}
                </h3>
                <p className="text-[10px] opacity-70">{card.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Glassmorphism Panel ── */}
        <section className="px-6 pb-6 relative z-10">
          <div
            className="rounded-xl p-5 border"
            style={{
              backgroundColor: hslStrAlpha(
                theme.surfaces.glassmorphism.color,
                theme.surfaces.glassmorphism.opacity
              ),
              backdropFilter: `blur(${theme.surfaces.glassmorphism.blur}px) saturate(${theme.surfaces.glassmorphism.saturation})`,
              WebkitBackdropFilter: `blur(${theme.surfaces.glassmorphism.blur}px) saturate(${theme.surfaces.glassmorphism.saturation})`,
              borderColor: `rgba(255,255,255,${theme.surfaces.glassmorphism.borderOpacity})`,
            }}
          >
            <h3
              className="text-sm font-bold mb-2"
              style={{ color: hslStr(theme.typography.headingColor), ...barrierStyle }}
            >
              Glassmorphism Panel
            </h3>
            <p className="text-xs" style={{ color: hslStr(theme.typography.bodyColor) }}>
              This panel demonstrates the frosted glass effect with adjustable opacity, blur, and
              saturation.
            </p>
          </div>
        </section>

        {/* ── Elevated Panel ── */}
        <section className="px-6 pb-6 relative z-10">
          <div
            className="rounded-xl p-5"
            style={{
              backgroundColor: hslStrAlpha(
                theme.surfaces.elevatedPanel.color,
                theme.surfaces.elevatedPanel.opacity
              ),
              backdropFilter: `blur(${theme.surfaces.elevatedPanel.blur}px)`,
              WebkitBackdropFilter: `blur(${theme.surfaces.elevatedPanel.blur}px)`,
              boxShadow: `0 ${theme.surfaces.elevatedPanel.elevation * 4}px ${theme.surfaces.elevatedPanel.elevation * 12}px rgba(0,0,0,${0.05 + theme.surfaces.elevatedPanel.elevation * 0.03})`,
            }}
          >
            <h3
              className="text-sm font-bold mb-2"
              style={{ color: hslStr(theme.typography.headingColor), ...barrierStyle }}
            >
              Elevated Panel
            </h3>
            <p className="text-xs" style={{ color: hslStr(theme.typography.bodyColor) }}>
              Elevated surface with configurable shadow depth and blur.
            </p>
          </div>
        </section>

        {/* ── Semantic Colors ── */}
        <section className="px-6 pb-6 relative z-10">
          <h2
            className="text-lg font-bold mb-3"
            style={{ color: hslStr(theme.typography.headingColor), ...barrierStyle }}
          >
            Semantic States
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {[
              { color: theme.semantic.success, fg: theme.semantic.successForeground, icon: <CheckCircle className="w-3.5 h-3.5" />, label: 'Success' },
              { color: theme.semantic.warning, fg: theme.semantic.warningForeground, icon: <AlertTriangle className="w-3.5 h-3.5" />, label: 'Warning' },
              { color: theme.semantic.error, fg: theme.semantic.errorForeground, icon: <XCircle className="w-3.5 h-3.5" />, label: 'Error' },
              { color: theme.semantic.info, fg: theme.semantic.infoForeground, icon: <Info className="w-3.5 h-3.5" />, label: 'Info' },
            ].map((item, i) => (
              <div
                key={i}
                className="flex items-center gap-2 rounded-lg px-3 py-2"
                style={{ backgroundColor: hslStr(item.color), color: hslStr(item.fg) }}
              >
                {item.icon}
                <span className="text-xs font-bold">{item.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ── Interactive States ── */}
        <section className="px-6 pb-6 relative z-10">
          <h2
            className="text-lg font-bold mb-3"
            style={{ color: hslStr(theme.typography.headingColor), ...barrierStyle }}
          >
            Interactive States
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
              style={{
                backgroundColor: hslStr(theme.colors.primary),
                color: hslStr(theme.colors.primaryForeground),
              }}
            >
              Default
            </button>
            <button
              className="px-3 py-1.5 rounded-lg text-xs font-bold"
              style={{
                backgroundColor: hslStr(theme.colors.primary),
                color: hslStr(theme.colors.primaryForeground),
                filter: `brightness(${theme.stateful.hover.brightness})`,
                transform: `scale(${theme.stateful.hover.scale})`,
              }}
            >
              :hover
            </button>
            <button
              className="px-3 py-1.5 rounded-lg text-xs font-bold"
              style={{
                backgroundColor: hslStr(theme.colors.primary),
                color: hslStr(theme.colors.primaryForeground),
                filter: `brightness(${theme.stateful.active.brightness})`,
                transform: `scale(${theme.stateful.active.scale})`,
              }}
            >
              :active
            </button>
            <button
              className="px-3 py-1.5 rounded-lg text-xs font-bold"
              style={{
                backgroundColor: hslStr(theme.colors.primary),
                color: hslStr(theme.colors.primaryForeground),
                outline: `${theme.stateful.focus.ringWidth}px solid ${hslStr(theme.stateful.focus.ringColor)}`,
                outlineOffset: `${theme.stateful.focus.ringOffset}px`,
              }}
            >
              :focus
            </button>
          </div>
        </section>

        {/* ── Links ── */}
        <section className="px-6 pb-6 relative z-10">
          <p className="text-xs" style={{ color: hslStr(theme.typography.bodyColor) }}>
            This is body text with a{' '}
            <span
              className="underline font-bold cursor-pointer"
              style={{ color: hslStr(theme.typography.linkColor) }}
            >
              link example
            </span>{' '}
            and a{' '}
            <span
              className="underline font-bold cursor-pointer"
              style={{ color: hslStr(theme.typography.linkHoverColor) }}
            >
              hovered link
            </span>
            .
          </p>
        </section>

        {/* ── Footer ── */}
        <footer
          className="px-6 py-5 border-t mt-auto"
          style={{
            backgroundColor: hslStrAlpha(
              theme.components.footer.background,
              theme.components.footer.backgroundOpacity
            ),
            color: hslStr(theme.components.footer.text),
            borderColor: hslStr(theme.components.footer.borderColor),
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold" style={barrierStyle}>
              Art Medical Center
            </span>
            <div className="flex gap-3">
              <Mail className="w-3.5 h-3.5 opacity-60" />
              <Phone className="w-3.5 h-3.5 opacity-60" />
              <MapPin className="w-3.5 h-3.5 opacity-60" />
            </div>
          </div>
          <p className="text-[10px] opacity-50">
            © 2026 Art Medical Center. All rights reserved.
          </p>
        </footer>
      </div>
    </div>
  );
}
