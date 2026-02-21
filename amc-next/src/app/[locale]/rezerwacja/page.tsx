import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';

export const revalidate = 3600;

interface Props { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return buildPageMetadata({ locale, path: 'rezerwacja', title: t('seo.booking.title'), description: t('seo.booking.description') });
}

export default async function BookingPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  return (
    <main className="relative z-10 py-20">
      <div className="container mx-auto px-4 max-w-2xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-semibold mb-4">{t('seo.booking.title')}</h1>
          <p className="text-muted-foreground">{t('seo.booking.description')}</p>
        </div>
        <div className="panel-glass-hover rounded-2xl p-8 border border-border/30">
          <p className="text-center text-muted-foreground">
            Aby umówić wizytę, prosimy o kontakt telefoniczny lub mailowy.
          </p>
          <div className="flex flex-col items-center gap-4 mt-6">
            <a href="tel:+48914336981" className="inline-flex items-center justify-center px-8 py-3 bg-primary text-primary-foreground rounded-full font-semibold hover:shadow-primary transition-all">
              +48 91 433 69 81
            </a>
            <a href="mailto:recepcja@artmedicalcenter.pl" className="text-primary font-semibold hover:underline">
              recepcja@artmedicalcenter.pl
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
