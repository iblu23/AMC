import type { ThemeConfig } from '@/types/theme';
import {
  hslStr,
  hslStrAlpha,
  getBarrierStyle,
  getCardStyle,
  getGlassStyle,
} from '../previewStyles';
import { staffData } from '@/data/staffData';
import { Mail, Phone, MapPin, Clock, Send, Facebook, Instagram } from 'lucide-react';

interface Props {
  theme: ThemeConfig;
}

// Real contact info mirroring ContactInfo.tsx and Footer.tsx
const CONTACT_INFO = [
  { icon: <MapPin className="w-4 h-4" />, iconColor: 'text-rose-500', label: 'Adres', detail: 'ul. Unii Lubelskiej 1, 71-252 Szczecin' },
  { icon: <Phone className="w-4 h-4" />, iconColor: 'text-blue-500', label: 'Telefon', detail: '+48 91 488 72 82' },
  { icon: <Mail className="w-4 h-4" />, iconColor: 'text-amber-600', label: 'Email', detail: 'recepcja@artmedicalcenter.pl' },
  { icon: <Clock className="w-4 h-4" />, iconColor: 'text-amber-500', label: 'Godziny', detail: 'Pon-Pt 8:00-18:00, Sob 9:00-14:00' },
];

export default function ContactPage({ theme }: Props) {
  const barrier = getBarrierStyle(theme);
  const card = getCardStyle(theme);
  const glass = getGlassStyle(theme);

  // Get available doctors for today (sample)
  const availableDoctors = staffData.filter(s => s.availableDays?.includes('Tuesday')).slice(0, 3);

  return (
    <>
      {/* Header — mirrors Contact.tsx hero panel */}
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
            Kontakt
          </h1>
          <p className="text-sm max-w-lg mx-auto text-center" style={{ color: hslStr(theme.typography.bodyColor) }}>
            Skontaktuj się z nami. Nasz zespół jest gotowy, aby pomóc Ci w każdym kroku.
          </p>
          <div
            className="h-[2px] w-16 mx-auto mt-3 rounded-full"
            style={{ background: `linear-gradient(90deg, transparent, ${hslStr(theme.colors.warm)}, ${hslStr(theme.colors.primary)}, ${hslStr(theme.colors.warm)}, transparent)` }}
          />
        </div>
      </section>

      {/* Contact Info — mirrors ContactInfo.tsx layout */}
      <section data-bp="cards" className="bp-padding px-6 pb-6 relative z-10">
        <div className="rounded-xl p-4 border" style={card}>
          <h3
            className="text-sm font-bold mb-3"
            style={{ color: hslStr(theme.colors.primary), ...barrier }}
          >
            Informacje kontaktowe
          </h3>
          <div className="space-y-3">
            {CONTACT_INFO.map((item, i) => (
              <div key={i} className="flex items-start gap-3">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: hslStrAlpha(theme.colors.background, 0.5),
                    color: hslStr(theme.colors.primary),
                  }}
                >
                  {item.icon}
                </div>
                <div>
                  <p className="text-[10px] font-bold" style={{ color: hslStr(theme.colors.primary) }}>
                    {item.label}
                  </p>
                  <p className="text-[10px] opacity-70">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
          {/* Social links — mirrors Footer.tsx */}
          <div className="flex gap-2 mt-3">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
              style={{
                backgroundColor: hslStrAlpha(theme.colors.background, 0.5),
                color: hslStr(theme.colors.primary),
              }}
            >
              <Facebook className="w-3.5 h-3.5" />
            </div>
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
              style={{
                backgroundColor: hslStrAlpha(theme.colors.background, 0.5),
                color: hslStr(theme.colors.primary),
              }}
            >
              <Instagram className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </section>

      {/* Contact Form — mirrors ContactForm.tsx */}
      <section data-bp="form" className="bp-padding px-6 pb-6 relative z-10">
        <div className="rounded-xl p-5 border" style={glass}>
          <h2
            className="text-lg font-bold mb-4"
            style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
          >
            Wyślij wiadomość
          </h2>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold mb-1 block" style={{ color: hslStr(theme.typography.bodyColor) }}>
                  Imię
                </label>
                <input
                  type="text"
                  placeholder="Anna"
                  className="w-full px-3 py-1.5 rounded-lg text-xs border outline-none transition-all"
                  style={{
                    backgroundColor: hslStrAlpha(theme.colors.background, 0.5),
                    borderColor: hslStr(theme.colors.border),
                    color: hslStr(theme.colors.foreground),
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = hslStr(theme.stateful.focus.ringColor);
                    e.currentTarget.style.boxShadow = `0 0 0 ${theme.stateful.focus.ringWidth}px ${hslStrAlpha(theme.stateful.focus.ringColor, 0.3)}`;
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = hslStr(theme.colors.border);
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
              </div>
              <div>
                <label className="text-[10px] font-bold mb-1 block" style={{ color: hslStr(theme.typography.bodyColor) }}>
                  Nazwisko
                </label>
                <input
                  type="text"
                  placeholder="Kowalska"
                  className="w-full px-3 py-1.5 rounded-lg text-xs border outline-none transition-all"
                  style={{
                    backgroundColor: hslStrAlpha(theme.colors.background, 0.5),
                    borderColor: hslStr(theme.colors.border),
                    color: hslStr(theme.colors.foreground),
                  }}
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold mb-1 block" style={{ color: hslStr(theme.typography.bodyColor) }}>
                Email
              </label>
              <input
                type="email"
                placeholder="anna@example.com"
                className="w-full px-3 py-1.5 rounded-lg text-xs border outline-none transition-all"
                style={{
                  backgroundColor: hslStrAlpha(theme.colors.background, 0.5),
                  borderColor: hslStr(theme.colors.border),
                  color: hslStr(theme.colors.foreground),
                }}
              />
            </div>
            <div>
              <label className="text-[10px] font-bold mb-1 block" style={{ color: hslStr(theme.typography.bodyColor) }}>
                Wiadomość
              </label>
              <textarea
                rows={3}
                placeholder="W czym możemy pomóc?"
                className="w-full px-3 py-1.5 rounded-lg text-xs border outline-none resize-none transition-all"
                style={{
                  backgroundColor: hslStrAlpha(theme.colors.background, 0.5),
                  borderColor: hslStr(theme.colors.border),
                  color: hslStr(theme.colors.foreground),
                }}
              />
            </div>
            <button
              className="px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-transform hover:scale-105"
              style={{
                backgroundColor: hslStr(theme.colors.primary),
                color: hslStr(theme.colors.primaryForeground),
                boxShadow: `0 4px 14px ${hslStrAlpha(theme.colors.primary, 0.4)}`,
              }}
            >
              <Send className="w-3 h-3" /> Wyślij
            </button>
          </div>
        </div>
      </section>

      {/* Available Doctors Today — real staffData */}
      <section data-bp="sidebar" className="bp-padding px-6 pb-6 relative z-10">
        <h2
          className="text-sm font-bold mb-3"
          style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
        >
          Dostępni specjaliści
        </h2>
        <div className="space-y-2">
          {availableDoctors.map((doc) => (
            <div key={doc.id} className="rounded-lg p-2.5 border flex items-center gap-2.5" style={card}>
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0"
                style={{
                  backgroundColor: hslStrAlpha(theme.colors.warm, 0.2),
                  color: hslStr(theme.colors.warm),
                }}
              >
                {doc.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-bold">{doc.name}</span>
                <span className="text-[9px] opacity-50 ml-1">· {doc.specialty}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Map Placeholder */}
      <section data-bp="table" className="bp-padding px-6 pb-6 relative z-10">
        <div
          className="rounded-xl h-28 border flex items-center justify-center"
          style={{
            backgroundColor: hslStrAlpha(theme.colors.muted, 0.3),
            borderColor: hslStr(theme.colors.border),
          }}
        >
          <div className="text-center">
            <MapPin className="w-5 h-5 mx-auto mb-1" style={{ color: hslStr(theme.colors.primary), opacity: 0.5 }} />
            <span className="text-[9px] opacity-40" style={{ color: hslStr(theme.typography.bodyColor) }}>
              ul. Unii Lubelskiej 1, 71-252 Szczecin
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
