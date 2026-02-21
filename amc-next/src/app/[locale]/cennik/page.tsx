import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

interface Props { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return buildPageMetadata({ locale, path: 'cennik', title: t('seo.pricing.title'), description: t('seo.pricing.description') });
}

export default async function PriceListPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  const procedures = await prisma.procedure.findMany({
    where: { isActive: 1 },
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
    select: { id: true, name: true, slug: true, category: true, price: true, priceText: true, durationMinutes: true },
  });

  const categories = [...new Set(procedures.map((p) => p.category).filter(Boolean))] as string[];

  return (
    <main className="relative z-10 py-20">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-semibold mb-4">{t('nav.pricing')}</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">{t('seo.pricing.description')}</p>
        </div>

        {categories.map((category) => (
          <div key={category} className="mb-10">
            <h2 className="text-xl font-semibold mb-4 text-primary border-b border-border/30 pb-2">{category}</h2>
            <div className="space-y-2">
              {procedures.filter((p) => p.category === category).map((proc) => (
                <Link key={proc.id} href={`/${locale}/zabiegi/${proc.slug}`} className="flex items-center justify-between py-3 px-4 rounded-xl hover:bg-card/50 transition-colors group">
                  <div>
                    <span className="font-medium group-hover:text-primary transition-colors">{proc.name}</span>
                    {proc.durationMinutes && <span className="text-xs text-muted-foreground ml-2">({proc.durationMinutes} min)</span>}
                  </div>
                  <span className="font-semibold text-primary whitespace-nowrap">
                    {proc.priceText || (proc.price > 0 ? `od ${proc.price.toLocaleString('pl-PL')} PLN` : 'Bezpłatnie')}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ))}

        <p className="text-xs text-muted-foreground text-center mt-8">
          * Podane ceny mają charakter orientacyjny. Ostateczna cena ustalana jest podczas konsultacji.
        </p>
      </div>
    </main>
  );
}
