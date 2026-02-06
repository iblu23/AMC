import type { ThemeConfig } from '@/types/theme';
import {
  hslStr,
  hslStrAlpha,
  getBarrierStyle,
  getCardStyle,
  getGlassStyle,
} from '../previewStyles';
import { procedureCategories } from '@/data/procedureData';
import { featuredProceduresData } from '@/data/featuredProcedures';
import { servicesData } from '@/data/servicesData';
import {
  Sparkles,
  Shield,
  HeartPulse,
  Bone,
  Users,
  Stethoscope,
  ArrowRight,
  ChevronRight,
} from 'lucide-react';

interface Props {
  theme: ThemeConfig;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  plasticSurgery: <Sparkles className="w-4 h-4" />,
  generalSurgery: <Shield className="w-4 h-4" />,
  aestheticMedicine: <HeartPulse className="w-4 h-4" />,
  laryngology: <Stethoscope className="w-4 h-4" />,
  orthopedics: <Bone className="w-4 h-4" />,
  aestheticGynecology: <Users className="w-4 h-4" />,
};

export default function ServicesPage({ theme }: Props) {
  const barrier = getBarrierStyle(theme);
  const card = getCardStyle(theme);
  const glass = getGlassStyle(theme);

  return (
    <>
      {/* Header */}
      <section data-bp="hero" className="bp-padding px-6 py-8 relative z-10">
        <div className="rounded-2xl p-5 border" style={glass}>
          <div
            className="h-[2px] w-16 mx-auto mb-3 rounded-full"
            style={{ background: `linear-gradient(90deg, transparent, ${hslStr(theme.colors.warm)}, ${hslStr(theme.colors.primary)}, ${hslStr(theme.colors.warm)}, transparent)` }}
          />
          <h1
            className="text-2xl font-bold mb-2 text-center"
            style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
          >
            Zabiegi
          </h1>
          <p className="text-sm max-w-lg mx-auto text-center" style={{ color: hslStr(theme.typography.bodyColor) }}>
            Kompleksowa oferta zabiegów chirurgii plastycznej i medycyny estetycznej.
            {' '}{procedureCategories.length} specjalizacji, {servicesData.length} kierunków.
          </p>
          <div
            className="h-[2px] w-16 mx-auto mt-3 rounded-full"
            style={{ background: `linear-gradient(90deg, transparent, ${hslStr(theme.colors.warm)}, ${hslStr(theme.colors.primary)}, ${hslStr(theme.colors.warm)}, transparent)` }}
          />
        </div>
      </section>

      {/* Featured Procedures — from featuredProceduresData */}
      <section data-bp="cards" className="bp-padding px-6 pb-6 relative z-10">
        <h2
          className="text-lg font-bold mb-3"
          style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
        >
          Polecane Zabiegi
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {featuredProceduresData.map((proc) => (
            <div
              key={proc.translationKey}
              className="rounded-xl overflow-hidden border transition-transform hover:scale-[1.02] cursor-pointer"
              style={card}
            >
              <div className="aspect-[16/9] overflow-hidden">
                <img
                  src={proc.image}
                  alt={proc.translationKey}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="p-3">
                <h3 className="text-[11px] font-bold capitalize" style={barrier}>
                  {proc.translationKey}
                </h3>
                <div className="flex items-center gap-1 mt-1">
                  <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: hslStr(theme.colors.primary) }}>
                    Więcej
                  </span>
                  <ChevronRight className="w-2.5 h-2.5" style={{ color: hslStr(theme.colors.primary) }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Procedure Categories — from procedureData.ts */}
      <section data-bp="sidebar" className="bp-padding px-6 pb-6 relative z-10">
        <h2
          className="text-lg font-bold mb-4"
          style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
        >
          Kategorie Zabiegów
        </h2>
        <div className="space-y-3">
          {procedureCategories.map((cat) => {
            const itemCount = cat.subcategories
              ? cat.subcategories.reduce((sum, sub) => sum + sub.items.length, 0)
              : (cat.items?.length || 0);

            return (
              <div key={cat.key} className="rounded-xl p-3.5 border" style={card}>
                <div className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: hslStrAlpha(theme.colors.primary, 0.12),
                      color: hslStr(theme.colors.primary),
                    }}
                  >
                    {CATEGORY_ICONS[cat.key] || <Sparkles className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[11px] font-bold capitalize" style={barrier}>
                      {cat.key.replace(/([A-Z])/g, ' $1').trim()}
                    </h3>
                    <p className="text-[9px] opacity-50">
                      {itemCount} zabiegów
                      {cat.subcategories && ` · ${cat.subcategories.length} podkategorii`}
                    </p>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 opacity-30 shrink-0" />
                </div>

                {/* Subcategories / items preview */}
                {cat.subcategories && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {cat.subcategories.map((sub) => (
                      <span
                        key={sub.key}
                        className="text-[8px] px-2 py-0.5 rounded-full font-bold capitalize"
                        style={{
                          backgroundColor: hslStrAlpha(theme.colors.accent, 0.1),
                          color: hslStr(theme.colors.accent),
                        }}
                      >
                        {sub.key} ({sub.items.length})
                      </span>
                    ))}
                  </div>
                )}
                {!cat.subcategories && cat.items && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {cat.items.map((item) => (
                      <span
                        key={item.key}
                        className="text-[8px] px-2 py-0.5 rounded-full font-bold capitalize"
                        style={{
                          backgroundColor: hslStrAlpha(theme.colors.muted, 0.3),
                          color: hslStr(theme.colors.mutedForeground),
                        }}
                      >
                        {item.key}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section data-bp="form" className="bp-padding px-6 pb-6 relative z-10">
        <div className="rounded-xl p-5 border text-center" style={glass}>
          <h3
            className="text-sm font-bold mb-2"
            style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
          >
            Umów konsultację
          </h3>
          <p className="text-[11px] opacity-70 mb-3" style={{ color: hslStr(theme.typography.bodyColor) }}>
            Nasi specjaliści pomogą dobrać najlepszy zabieg dopasowany do Twoich potrzeb.
          </p>
          <button
            className="px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 mx-auto transition-transform hover:scale-105"
            style={{
              backgroundColor: hslStr(theme.colors.primary),
              color: hslStr(theme.colors.primaryForeground),
              boxShadow: `0 4px 14px ${hslStrAlpha(theme.colors.primary, 0.4)}`,
            }}
          >
            Kontakt <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </section>
    </>
  );
}
