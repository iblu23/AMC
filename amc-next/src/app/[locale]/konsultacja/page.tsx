import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import Link from 'next/link';

export const revalidate = 3600;

interface Props { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return buildPageMetadata({ locale, path: 'konsultacja', title: t('seo.consultation.title'), description: t('seo.consultation.description') });
}

export default async function ConsultationPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  return (
    <main className="relative z-10 py-20">
      <div className="container mx-auto px-4 max-w-3xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-semibold mb-4">{t('seo.consultation.title')}</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">{t('seo.consultation.description')}</p>
        </div>

        <div className="panel-glass-hover rounded-2xl p-8 border border-border/30 mb-8">
          <h2 className="text-2xl font-semibold mb-4">Bezpłatna konsultacja</h2>
          <p className="text-muted-foreground mb-6">
            Oferujemy bezpłatną wstępną konsultację, podczas której nasi specjaliści omówią Twoje oczekiwania
            i zaproponują najlepsze rozwiązania.
          </p>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">1</span>
              <span className="text-sm">Kontakt telefoniczny lub mailowy</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">2</span>
              <span className="text-sm">Wstępna rozmowa z koordynatorem</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">3</span>
              <span className="text-sm">Konsultacja z lekarzem specjalistą</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">4</span>
              <span className="text-sm">Indywidualny plan leczenia</span>
            </div>
          </div>
        </div>

        <div className="text-center">
          <a
            href="tel:+48914336981"
            className="inline-flex items-center justify-center px-10 py-4 bg-primary text-primary-foreground rounded-full font-semibold text-lg shadow-primary hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 mb-4"
          >
            Zadzwoń: +48 91 433 69 81
          </a>
          <p className="text-sm text-muted-foreground">
            lub{' '}
            <Link href={`/${locale}/kontakt`} className="text-primary hover:underline">
              napisz do nas
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
