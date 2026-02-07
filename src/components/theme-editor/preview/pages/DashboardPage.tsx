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
import { testimonials } from '@/data/testimonialsData';
import { useNews } from '@/hooks/useNews';
import { galleryImages } from '@/data/galleryImages';
import { procedureCategories } from '@/data/procedureData';
import { servicesData } from '@/data/servicesData';
import {
  Users,
  Stethoscope,
  Star,
  Image,
  BarChart3,
  ArrowUpRight,
  MoreHorizontal,
  Newspaper,
  Quote,
} from 'lucide-react';

interface Props {
  theme: ThemeConfig;
}

export default function DashboardPage({ theme }: Props) {
  const barrier = getBarrierStyle(theme);
  const card = getCardStyle(theme);
  const glass = getGlassStyle(theme);
  const elevated = getElevatedStyle(theme);
  const { articles: newsArticles } = useNews(1, 3);

  // Derive real stats from data
  const totalProcedures = procedureCategories.reduce((sum, cat) => {
    if (cat.subcategories) return sum + cat.subcategories.reduce((s, sub) => s + sub.items.length, 0);
    return sum + (cat.items?.length || 0);
  }, 0);

  const stats = [
    { icon: <Users className="w-4 h-4" />, label: 'Specjalistów', value: String(staffData.length), detail: `${servicesData.length} specjalizacji` },
    { icon: <Stethoscope className="w-4 h-4" />, label: 'Zabiegów', value: String(totalProcedures), detail: `${procedureCategories.length} kategorii` },
    { icon: <Star className="w-4 h-4" />, label: 'Opinii', value: String(testimonials.length), detail: `Śr. ${(testimonials.reduce((s, t) => s + t.rating, 0) / testimonials.length).toFixed(1)}★` },
    { icon: <Image className="w-4 h-4" />, label: 'Galeria', value: String(galleryImages.length), detail: `${newsArticles.length} aktualności` },
  ];

  // Build bookings from real staff + procedure data
  const sampleBookings = staffData.slice(0, 5).map((doc, i) => {
    const procedures = ['Konsultacja', 'Botox', 'Laser', 'Mezoterapia', 'Kwas hialuronowy'];
    const statuses = ['potwierdzona', 'oczekująca', 'potwierdzona', 'anulowana', 'potwierdzona'] as const;
    const times = ['09:00', '10:30', '11:00', '13:00', '14:30'];
    return {
      name: doc.name.split(' ').slice(1).join(' ').charAt(0) + '.' + ' ' + doc.name.split(' ')[0].replace('Dr.', '').trim(),
      specialty: doc.specialty,
      service: procedures[i],
      time: times[i],
      status: statuses[i],
    };
  });

  const statusColors: Record<string, { bg: string; text: string }> = {
    potwierdzona: { bg: hslStrAlpha(theme.semantic.success, 0.15), text: hslStr(theme.semantic.success) },
    'oczekująca': { bg: hslStrAlpha(theme.semantic.warning, 0.15), text: hslStr(theme.semantic.warning) },
    anulowana: { bg: hslStrAlpha(theme.semantic.error, 0.15), text: hslStr(theme.semantic.error) },
  };

  return (
    <>
      {/* Dashboard Header */}
      <section data-bp="hero" className="bp-padding px-6 py-6 relative z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1
              className="text-xl font-bold mb-1"
              style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
            >
              Panel Administracyjny
            </h1>
            <p className="text-[11px] opacity-60" style={{ color: hslStr(theme.typography.bodyColor) }}>
              Przegląd kliniki Art Medical Center
            </p>
          </div>
          <button
            className="px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
            style={{
              backgroundColor: hslStr(theme.colors.primary),
              color: hslStr(theme.colors.primaryForeground),
            }}
          >
            + Nowa wizyta
          </button>
        </div>
      </section>

      {/* Stats Grid — derived from real data */}
      <section data-bp="cards" className="bp-padding px-6 pb-5 relative z-10">
        <div className="grid grid-cols-4 gap-3">
          {stats.map((stat, i) => (
            <div key={i} className="rounded-xl p-3 border" style={card}>
              <div className="flex items-center justify-between mb-2">
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center"
                  style={{
                    backgroundColor: hslStrAlpha(theme.colors.primary, 0.12),
                    color: hslStr(theme.colors.primary),
                  }}
                >
                  {stat.icon}
                </div>
                <MoreHorizontal className="w-3.5 h-3.5 opacity-30" />
              </div>
              <div className="text-sm font-bold" style={barrier}>{stat.value}</div>
              <div className="flex items-center justify-between mt-0.5">
                <span className="text-[9px] opacity-50">{stat.label}</span>
                <span
                  className="text-[9px] font-bold flex items-center gap-0.5"
                  style={{ color: hslStr(theme.semantic.success) }}
                >
                  <ArrowUpRight className="w-2.5 h-2.5" />
                  {stat.detail}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Chart + Recent Reviews */}
      <section data-bp="sidebar" className="bp-padding px-6 pb-5 relative z-10">
        <div className="grid grid-cols-3 gap-3">
          {/* Chart — procedure distribution */}
          <div className="col-span-2 rounded-xl p-4 border" style={glass}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold" style={{ color: hslStr(theme.typography.headingColor), ...barrier }}>
                Zabiegi wg kategorii
              </h3>
            </div>
            <div className="flex items-end gap-2 h-20">
              {procedureCategories.map((cat, i) => {
                const count = cat.subcategories
                  ? cat.subcategories.reduce((s, sub) => s + sub.items.length, 0)
                  : (cat.items?.length || 0);
                const maxCount = Math.max(...procedureCategories.map(c =>
                  c.subcategories ? c.subcategories.reduce((s, sub) => s + sub.items.length, 0) : (c.items?.length || 0)
                ));
                const pct = (count / maxCount) * 100;
                return (
                  <div key={cat.key} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      className="w-full rounded-t transition-all"
                      style={{
                        height: `${pct}%`,
                        backgroundColor: i === 0
                          ? hslStr(theme.colors.primary)
                          : hslStrAlpha(theme.colors.primary, 0.15 + (i * 0.12)),
                      }}
                    />
                    <span className="text-[6px] opacity-40 text-center leading-tight">
                      {cat.key.replace(/([A-Z])/g, '\n$1').trim().split('\n')[0]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Reviews — real testimonials */}
          <aside className="rounded-xl p-4 border" style={card}>
            <h3 className="text-xs font-bold mb-3 flex items-center gap-1" style={{ color: hslStr(theme.typography.headingColor), ...barrier }}>
              <Quote className="w-3 h-3" />
              Ostatnie opinie
            </h3>
            <div className="space-y-2.5">
              {testimonials.slice(0, 4).map((review) => (
                <div key={review.id} className="flex items-start gap-1.5">
                  <div
                    className="w-1.5 h-1.5 rounded-full mt-1 shrink-0"
                    style={{ backgroundColor: hslStr(theme.colors.warm) }}
                  />
                  <div>
                    <p className="text-[8px] leading-tight line-clamp-2 opacity-70">
                      {review.text.slice(0, 60)}…
                    </p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span className="text-[7px] font-bold">{review.author}</span>
                      <div className="flex">
                        {Array.from({ length: review.rating }).map((_, i) => (
                          <Star key={i} className="w-1.5 h-1.5 fill-current" style={{ color: hslStr(theme.colors.warm) }} />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </section>

      {/* News Feed — real newsData */}
      <section data-bp="news" className="bp-padding px-6 pb-6 relative z-10">
        <h2
          className="text-lg font-bold mb-3"
          style={{ color: hslStr(theme.typography.headingColor), ...barrier }}
        >
          <Newspaper className="w-3.5 h-3.5" /> Aktualności
        </h2>
        <div className="grid grid-cols-4 gap-2">
          {newsArticles.slice(0, 4).map((article) => (
            <div key={article.id} className="rounded-lg overflow-hidden border cursor-pointer transition-transform hover:scale-[1.02]" style={card}>
              <div className="aspect-[4/3] overflow-hidden">
                {article.image_url && (
                  <img
                    src={article.image_url}
                    alt={article.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                )}
              </div>
              <div className="p-2">
                <span className="text-[8px] opacity-50">
                  {article.published_at
                    ? new Date(article.published_at).toLocaleDateString('pl-PL', { day: '2-digit', month: 'short', year: 'numeric' })
                    : ''}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bookings Table — derived from real staffData */}
      <section data-bp="table" className="bp-padding px-6 pb-6 relative z-10">
        <div className="rounded-xl border overflow-hidden" style={elevated}>
          <div className="px-4 py-2.5 border-b" style={{ borderColor: hslStr(theme.colors.border) }}>
            <h3 className="text-xs font-bold flex items-center gap-1" style={{ color: hslStr(theme.typography.headingColor), ...barrier }}>
              <BarChart3 className="w-3 h-3" />
              Dzisiejsze wizyty
            </h3>
          </div>
          <table className="w-full">
            <thead>
              <tr style={{ borderColor: hslStr(theme.colors.border) }}>
                {['Pacjent', 'Specjalista', 'Zabieg', 'Godz.', 'Status'].map((h) => (
                  <th
                    key={h}
                    className="text-left text-[9px] font-bold uppercase tracking-wider px-3 py-2 border-b"
                    style={{ color: hslStr(theme.typography.bodyColor), opacity: 0.5, borderColor: hslStr(theme.colors.border) }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sampleBookings.map((booking, i) => (
                <tr
                  key={i}
                  className="border-b last:border-b-0"
                  style={{ borderColor: hslStrAlpha(theme.colors.border, 0.3) }}
                >
                  <td className="px-3 py-2 text-[10px] font-bold">{booking.name}</td>
                  <td className="px-3 py-2 text-[9px] opacity-60">{booking.specialty}</td>
                  <td className="px-3 py-2 text-[10px] opacity-70">{booking.service}</td>
                  <td className="px-3 py-2 text-[10px] opacity-70">{booking.time}</td>
                  <td className="px-3 py-2">
                    <span
                      className="px-2 py-0.5 rounded-full text-[9px] font-bold capitalize"
                      style={{
                        backgroundColor: statusColors[booking.status]?.bg,
                        color: statusColors[booking.status]?.text,
                      }}
                    >
                      {booking.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
