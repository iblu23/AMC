import { Suspense } from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import Link from 'next/link';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return buildPageMetadata({
    locale,
    path: '',
    title: t('seo.home.title'),
    description: t('seo.home.description'),
    keywords: t('seo.home.keywords'),
  });
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  const [staffData, testimonialsData] = await Promise.all([
    prisma.staff.findMany({
      where: { isActive: 1 },
      orderBy: { orderIndex: 'asc' },
      take: 6,
    }),
    prisma.testimonial.findMany({
      where: { isVisible: 1 },
      orderBy: { orderIndex: 'asc' },
      take: 10,
    }),
  ]);

  const specialties = [
    { key: 'aestheticMedicine', icon: '✨' },
    { key: 'cosmeticSurgery', icon: '🏥' },
    { key: 'generalSurgery', icon: '⚕️' },
    { key: 'orthopedics', icon: '🦴' },
    { key: 'aestheticGynecology', icon: '🌸' },
    { key: 'laryngology', icon: '👂' },
  ];

  return (
    <main className="relative z-10">
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <div className="container mx-auto px-4 text-center relative z-10">
          <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4 font-medium">
            {t('hero.tagline')}
          </p>
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-semibold mb-6">
            {t('hero.headline.line1Start')}{' '}
            <span className="text-gradient">{t('hero.headline.highlight')}</span>
            <br />
            {t('hero.headline.line2')}
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            {t('hero.description')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href={`/${locale}/konsultacja`}
              className="inline-flex items-center justify-center px-8 py-4 bg-primary text-primary-foreground rounded-full font-semibold text-lg shadow-primary hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
            >
              {t('hero.primaryCta')}
            </Link>
            <Link
              href={`/${locale}/nasze-centrum`}
              className="inline-flex items-center justify-center px-8 py-4 border-2 border-primary/30 text-primary rounded-full font-semibold text-lg hover:bg-primary/5 transition-all duration-300"
            >
              {t('hero.secondaryCta')}
            </Link>
          </div>
        </div>
      </section>

      {/* Specialties Section */}
      <section className="py-20 relative">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-semibold mb-4">{t('home.about.title')}</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">{t('home.about.description')}</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {specialties.map((specialty) => (
              <div
                key={specialty.key}
                className="panel-glass-hover rounded-2xl p-6 text-center border border-border/30"
              >
                <div className="text-3xl mb-3">{specialty.icon}</div>
                <p className="text-sm font-semibold text-foreground">
                  {t(`home.specialties.${specialty.key}`)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Staff Preview Section */}
      {staffData.length > 0 && (
        <section className="py-20 relative">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-semibold mb-4">{t('home.team.label')}</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
              {staffData.map((member) => (
                <Link
                  key={member.id}
                  href={`/${locale}/zespol`}
                  className="panel-glass-hover rounded-2xl p-4 text-center border border-border/30 block"
                >
                  {member.imageUrl && (
                    <div className="w-20 h-20 mx-auto mb-3 rounded-full overflow-hidden bg-muted">
                      <img
                        src={member.imageUrl}
                        alt={member.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}
                  <p className="text-sm font-semibold">{member.name}</p>
                  <p className="text-xs text-muted-foreground">{member.title}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Testimonials Section */}
      {testimonialsData.length > 0 && (
        <section className="py-20 relative">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-semibold mb-4">{t('nav.testimonials')}</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {testimonialsData.slice(0, 6).map((testimonial) => (
                <div
                  key={testimonial.id}
                  className="panel-glass-hover rounded-2xl p-6 border border-border/30"
                >
                  <div className="flex items-center gap-1 mb-3">
                    {Array.from({ length: testimonial.rating }).map((_, i) => (
                      <span key={i} className="text-yellow-500">★</span>
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-4">
                    &ldquo;{testimonial.content}&rdquo;
                  </p>
                  <p className="text-sm font-semibold">{testimonial.author}</p>
                  {testimonial.source !== 'manual' && (
                    <p className="text-xs text-muted-foreground">{testimonial.source}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA Section */}
      <section className="py-20 relative">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-semibold mb-6">{t('hero.primaryCta')}</h2>
          <Link
            href={`/${locale}/kontakt`}
            className="inline-flex items-center justify-center px-10 py-4 bg-primary text-primary-foreground rounded-full font-semibold text-lg shadow-primary hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
          >
            {t('nav.contact')}
          </Link>
        </div>
      </section>
    </main>
  );
}
