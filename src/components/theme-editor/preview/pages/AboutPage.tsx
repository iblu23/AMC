import type { ThemeConfig } from '@/types/theme';
import {
  hslStr,
  hslStrAlpha,
  getBarrierStyle,
  getCardStyle,
  getGlassStyle,
  getElevatedStyle,
} from '../previewStyles';
import { staffData } from '@/data/staffData';
import { servicesData } from '@/data/servicesData';
import { Award, Users, Clock, Globe, ShieldCheck, Stethoscope } from 'lucide-react';

interface Props {
  theme: ThemeConfig;
}

export default function AboutPage({ theme }: Props) {
  const barrier = getBarrierStyle(theme);
  const card = getCardStyle(theme);
  const glass = getGlassStyle(theme);
  const elevated = getElevatedStyle(theme);

  return (
    <>
      {/* About Hero — mirrors Contact.tsx hero panel style */}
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
            Nasze Centrum
          </h1>
          <p className="text-sm max-w-lg mx-auto leading-relaxed text-center" style={{ color: hslStr(theme.typography.bodyColor) }}>
            Art Medical Center to nowoczesna klinika chirurgii plastycznej i medycyny estetycznej
            w Szczecinie. Nasz zespół {staffData.length} specjalistów łączy artyzm z precyzją medyczną.
          </p>
          <div
            className="h-[2px] w-16 mx-auto mt-3 rounded-full"
            style={{ background: `linear-gradient(90deg, transparent, ${hslStr(theme.colors.warm)}, ${hslStr(theme.colors.primary)}, ${hslStr(theme.colors.warm)}, transparent)` }}
          />
        </div>
      </section>

      {/* Stats — derived from real data counts */}
      <section data-bp="cards" className="bp-padding px-6 pb-6 relative z-10">
        <div className="grid grid-cols-4 gap-3">
          {[
            { icon: <Users className="w-4 h-4" />, value: String(staffData.length), label: 'Specjalistów' },
            { icon: <Stethoscope className="w-4 h-4" />, value: String(servicesData.length), label: 'Specjalizacji' },
            { icon: <Clock className="w-4 h-4" />, value: `${Math.max(...staffData.map(s => s.experience))}+`, label: 'Lat doświadczenia' },
            { icon: <Globe className="w-4 h-4" />, value: String([...new Set(staffData.flatMap(s => s.languages || []))].length), label: 'Języków' },
          ].map((stat, i) => (
            <div key={i} className="rounded-xl p-3 border text-center" style={card}>
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center mx-auto mb-2"
                style={{
                  backgroundColor: hslStrAlpha(theme.colors.accent, 0.15),
                  color: hslStr(theme.colors.accent),
                }}
              >
                {stat.icon}
              </div>
              <div className="text-sm font-bold" style={barrier}>{stat.value}</div>
              <div className="text-[10px] opacity-60">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Safety & Technology — mirrors OurCenter/SafetyPillars */}
      <section data-bp="glass-panel" className="bp-padding px-6 pb-6 relative z-10">
        <div className="rounded-xl p-5 border" style={glass}>
          <h2
            className="text-lg font-bold mb-3"
            style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
          >
            Bezpieczeństwo i Technologia
          </h2>
          <p className="text-xs leading-relaxed mb-3" style={{ color: hslStr(theme.typography.bodyColor) }}>
            Klinika wyposażona jest w najnowocześniejszy sprzęt medyczny, zapewniając
            najwyższe standardy bezpieczeństwa i komfortu pacjentów.
          </p>
          <div className="flex flex-wrap gap-2">
            {['Innowacja', 'Bezpieczeństwo', 'Precyzja', 'Komfort', 'Profesjonalizm'].map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-1 rounded-full text-[10px] font-bold"
                style={{
                  backgroundColor: hslStrAlpha(theme.colors.primary, 0.12),
                  color: hslStr(theme.colors.primary),
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Full Team — all real staffData */}
      <section data-bp="sidebar" className="bp-padding px-6 pb-6 relative z-10">
        <h2
          className="text-lg font-bold mb-4"
          style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
        >
          Nasz Zespół
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {staffData.map((doc) => (
            <div key={doc.id} className="rounded-xl p-3.5 border" style={card}>
              <div className="flex items-start gap-2.5">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                  style={{
                    backgroundColor: hslStrAlpha(theme.colors.warm, 0.2),
                    color: hslStr(theme.colors.warm),
                  }}
                >
                  {doc.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[11px] font-bold leading-tight" style={barrier}>{doc.name}</h3>
                  <p className="text-[9px] opacity-60">{doc.title}</p>
                  <p className="text-[9px] mt-0.5" style={{ color: hslStr(theme.colors.accent) }}>
                    {doc.specialty} · {doc.experience} lat
                  </p>
                  {doc.languages && (
                    <div className="flex gap-1 mt-1">
                      {doc.languages.map((lang) => (
                        <span
                          key={lang}
                          className="text-[7px] px-1.5 py-0.5 rounded-full"
                          style={{
                            backgroundColor: hslStrAlpha(theme.colors.muted, 0.3),
                            color: hslStr(theme.colors.mutedForeground),
                          }}
                        >
                          {lang}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Certifications highlight */}
      <section data-bp="table" className="bp-padding px-6 pb-6 relative z-10">
        <div className="rounded-xl border overflow-hidden" style={elevated}>
          <div className="px-4 py-2.5 border-b" style={{ borderColor: hslStr(theme.colors.border) }}>
            <h3 className="text-xs font-bold flex items-center gap-1.5" style={{ color: hslStr(theme.typography.headingColor), ...barrier }}>
              <ShieldCheck className="w-3.5 h-3.5" /> Certyfikaty i Kwalifikacje
            </h3>
          </div>
          <div className="p-3 space-y-2">
            {staffData.filter(s => s.certifications && s.certifications.length > 0).slice(0, 3).map((doc) => (
              <div key={doc.id} className="flex items-start gap-2 text-[10px]">
                <Award className="w-3 h-3 shrink-0 mt-0.5" style={{ color: hslStr(theme.colors.warm) }} />
                <div>
                  <span className="font-bold">{doc.name}</span>
                  <span className="opacity-50"> — </span>
                  <span className="opacity-70">
                    {doc.certifications!.map(c => c.name).join(', ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
