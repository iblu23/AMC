import type { ThemeConfig } from '@/types/theme';
import {
  hslStr,
  hslStrAlpha,
  getBarrierStyle,
  getCardStyle,
  getGlassStyle,
} from '../previewStyles';
import { servicesData } from '@/data/servicesData';
import { staffData } from '@/data/staffData';
import { testimonials } from '@/data/testimonialsData';
import { galleryImages } from '@/data/galleryImages';
import {
  ArrowRight,
  Star,
  Sparkles,
  Shield,
  HeartPulse,
  Ear,
  Bone,
  Users,
  Quote,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Info,
} from 'lucide-react';

interface Props {
  theme: ThemeConfig;
}

const SERVICE_ICONS: Record<string, React.ReactNode> = {
  plasticSurgery: <Sparkles className="w-4 h-4" />,
  generalSurgery: <Shield className="w-4 h-4" />,
  aestheticMedicine: <HeartPulse className="w-4 h-4" />,
  laryngology: <Ear className="w-4 h-4" />,
  orthopedics: <Bone className="w-4 h-4" />,
  aestheticGynecology: <Users className="w-4 h-4" />,
};

export default function HomePage({ theme }: Props) {
  const barrier = getBarrierStyle(theme);
  const card = getCardStyle(theme);
  const glass = getGlassStyle(theme);
  const topTestimonials = testimonials.slice(0, 3);
  const previewGallery = galleryImages.slice(0, 6);

  return (
    <>
      {/* Hero — mirrors src/components/Hero.tsx structure */}
      <section data-bp="hero" className="bp-padding px-6 py-10 text-center relative z-10">
        <div
          className="rounded-2xl p-6 border"
          style={glass}
        >
          <div
            className="h-[2px] w-16 mx-auto mb-4 rounded-full"
            style={{ background: `linear-gradient(90deg, transparent, ${hslStr(theme.colors.warm)}, ${hslStr(theme.colors.primary)}, ${hslStr(theme.colors.warm)}, transparent)` }}
          />
          <h1
            className="text-2xl font-bold mb-2"
            style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
          >
            Art Medical Center
          </h1>
          <p
            className="text-sm mb-5 max-w-md mx-auto leading-relaxed"
            style={{ color: hslStr(theme.typography.bodyColor) }}
          >
            Klinika chirurgii plastycznej i medycyny estetycznej w Szczecinie.
            Profesjonalizm, bezpieczeństwo i najwyższa jakość opieki.
          </p>
          <div
            className="h-[2px] w-16 mx-auto mb-5 rounded-full"
            style={{ background: `linear-gradient(90deg, transparent, ${hslStr(theme.colors.warm)}, ${hslStr(theme.colors.primary)}, ${hslStr(theme.colors.warm)}, transparent)` }}
          />
          <div className="flex gap-3 justify-center">
            <button
              className="px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-transform hover:scale-105"
              style={{
                backgroundColor: hslStr(theme.colors.primary),
                color: hslStr(theme.colors.primaryForeground),
                boxShadow: `0 4px 14px ${hslStrAlpha(theme.colors.primary, 0.4)}`,
              }}
            >
              Umów wizytę <ArrowRight className="w-3 h-3" />
            </button>
            <button
              className="px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider border transition-transform hover:scale-105"
              style={{
                backgroundColor: hslStrAlpha(theme.colors.secondary, 0.5),
                color: hslStr(theme.colors.secondaryForeground),
                borderColor: hslStr(theme.colors.border),
              }}
            >
              Nasze Centrum
            </button>
          </div>
        </div>
      </section>

      {/* Liquid Clinical Specialty Icons — mirrors Hero.tsx LiquidClinicalIcon grid */}
      <section data-bp="hero-liquid-clinical" className="bp-padding px-6 pb-6 relative z-10">
        <div className="rounded-2xl p-4 border" style={glass}>
          <div className="grid grid-cols-3 gap-3">
            {servicesData.map((svc) => (
              <div
                key={svc.key}
                className="flex flex-col items-center gap-1.5 group cursor-pointer"
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center transition-all group-hover:scale-110 group-hover:shadow-lg"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.88)',
                    backdropFilter: 'blur(12px) saturate(1.4)',
                    border: '1px solid rgba(255,255,255,0.5)',
                    boxShadow: `0 4px 16px -2px ${hslStrAlpha(theme.colors.primary, 0.12)}`,
                  }}
                >
                  <span style={{ color: hslStr(theme.colors.primary), filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.08))' }}>
                    {SERVICE_ICONS[svc.key] || <Sparkles className="w-4 h-4" />}
                  </span>
                </div>
                <span
                  className="text-[8px] font-semibold uppercase tracking-wider text-center leading-tight"
                  style={{
                    background: `linear-gradient(135deg, ${hslStr(theme.colors.primary)}, ${hslStr(theme.colors.accent)}, ${hslStr(theme.colors.warm)})`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {svc.key.replace(/([A-Z])/g, ' $1').trim()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section — mirrors src/components/AboutSection.tsx */}
      <section data-bp="glass-panel" className="bp-padding px-6 pb-6 relative z-10">
        <div className="rounded-2xl p-5 border" style={glass}>
          <span
            className="text-[9px] font-bold uppercase tracking-[0.2em] block mb-1"
            style={{ color: hslStr(theme.colors.muted) }}
          >
            O nas
          </span>
          <h2
            className="text-lg font-bold mb-3"
            style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
          >
            Art Medical Center
          </h2>
          <p className="text-xs leading-relaxed mb-2" style={{ color: hslStr(theme.typography.bodyColor) }}>
            Nasz zespół doświadczonych specjalistów łączy artyzm z precyzją medyczną,
            aby zapewnić wyjątkowe rezultaty w chirurgii plastycznej i medycynie estetycznej.
          </p>
          <p className="text-xs leading-relaxed" style={{ color: hslStr(theme.typography.bodyColor) }}>
            Klinika wyposażona jest w najnowocześniejszy sprzęt medyczny, zapewniając
            najwyższe standardy bezpieczeństwa i komfortu pacjentów.
          </p>
          <button
            className="mt-3 px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 transition-transform hover:scale-105"
            style={{
              backgroundColor: hslStrAlpha(theme.colors.primary, 0.8),
              color: hslStr(theme.colors.primaryForeground),
            }}
          >
            Czytaj więcej <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </section>

      {/* Team Preview — real staffData */}
      <section data-bp="sidebar" className="bp-padding px-6 pb-6 relative z-10">
        <h2
          className="text-lg font-bold mb-4"
          style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
        >
          Nasz Zespół
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {staffData.slice(0, 3).map((doc) => (
            <div key={doc.id} className="rounded-xl p-3 border text-center" style={card}>
              <div
                className="w-10 h-10 rounded-full mx-auto mb-2 flex items-center justify-center text-xs font-bold"
                style={{
                  backgroundColor: hslStrAlpha(theme.colors.warm, 0.2),
                  color: hslStr(theme.colors.warm),
                }}
              >
                {doc.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </div>
              <h3 className="text-[10px] font-bold leading-tight" style={barrier}>{doc.name}</h3>
              <p className="text-[8px] opacity-60 mt-0.5">{doc.specialty}</p>
              <p className="text-[8px] mt-0.5" style={{ color: hslStr(theme.colors.accent) }}>
                {doc.experience} lat doświadczenia
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Gallery Preview — real galleryImages */}
      <section data-bp="elevated-panel" className="bp-padding px-6 pb-6 relative z-10">
        <h2
          className="text-lg font-bold mb-3"
          style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
        >
          Galeria
        </h2>
        <div className="grid grid-cols-3 gap-1.5 rounded-xl overflow-hidden">
          {previewGallery.map((img, i) => (
            <div
              key={i}
              className="aspect-square rounded-lg overflow-hidden border"
              style={{ borderColor: hslStrAlpha(theme.colors.border, 0.3) }}
            >
              <img
                src={img}
                alt={`Gallery ${i + 1}`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials — real testimonialsData */}
      <section data-bp="form" className="bp-padding px-6 pb-6 relative z-10">
        <h2
          className="text-lg font-bold mb-3"
          style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
        >
          Opinie Pacjentów
        </h2>
        <div className="space-y-2.5">
          {topTestimonials.map((t) => (
            <div key={t.id} className="rounded-xl p-3.5 border" style={card}>
              <div className="flex items-start gap-2">
                <Quote className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-40" />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] leading-relaxed line-clamp-2 opacity-80">
                    {t.text.slice(0, 120)}…
                  </p>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[9px] font-bold">{t.author}</span>
                    <div className="flex gap-0.5">
                      {Array.from({ length: t.rating }).map((_, i) => (
                        <Star key={i} className="w-2.5 h-2.5 fill-current" style={{ color: hslStr(theme.colors.warm) }} />
                      ))}
                    </div>
                  </div>
                  <span className="text-[8px] opacity-50">{t.procedure}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Semantic States */}
      <section data-bp="semantic" className="bp-padding px-6 pb-6 relative z-10">
        <h2
          className="text-lg font-bold mb-3"
          style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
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

      {/* Interactive States */}
      <section data-bp="interactive" className="bp-padding px-6 pb-6 relative z-10">
        <h2
          className="text-lg font-bold mb-3"
          style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
        >
          Interactive States
        </h2>
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Default', extra: {} },
            { label: ':hover', extra: { filter: `brightness(${theme.stateful.hover.brightness})`, transform: `scale(${theme.stateful.hover.scale})` } },
            { label: ':active', extra: { filter: `brightness(${theme.stateful.active.brightness})`, transform: `scale(${theme.stateful.active.scale})` } },
            { label: ':focus', extra: { outline: `${theme.stateful.focus.ringWidth}px solid ${hslStr(theme.stateful.focus.ringColor)}`, outlineOffset: `${theme.stateful.focus.ringOffset}px` } },
          ].map((btn, i) => (
            <button
              key={i}
              className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
              style={{
                backgroundColor: hslStr(theme.colors.primary),
                color: hslStr(theme.colors.primaryForeground),
                ...btn.extra,
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </section>

      {/* Links */}
      <section data-bp="links" className="bp-padding px-6 pb-6 relative z-10">
        <p className="text-xs" style={{ color: hslStr(theme.typography.bodyColor) }}>
          Tekst z{' '}
          <span className="underline font-bold cursor-pointer" style={{ color: hslStr(theme.typography.linkColor) }}>
            linkiem
          </span>{' '}
          oraz{' '}
          <span className="underline font-bold cursor-pointer" style={{ color: hslStr(theme.typography.linkHoverColor) }}>
            linkiem po najechaniu
          </span>.
        </p>
      </section>
    </>
  );
}
