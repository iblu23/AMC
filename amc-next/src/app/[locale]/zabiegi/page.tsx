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
  return buildPageMetadata({ locale, path: 'zabiegi', title: t('seo.procedures.title'), description: t('seo.procedures.description') });
}

export default async function ProceduresPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  const procedures = await prisma.procedure.findMany({
    where: { isActive: 1 },
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
  });

  const categories = [...new Set(procedures.map((p) => p.category).filter(Boolean))] as string[];

  return (
    <main className="relative z-10 py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-semibold mb-4">{t('nav.procedures')}</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">{t('seo.procedures.description')}</p>
        </div>

        {categories.map((category) => (
          <div key={category} className="mb-12">
            <h2 className="text-2xl font-semibold mb-6 text-primary">{category}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {procedures
                .filter((p) => p.category === category)
                .map((procedure) => (
                  <Link
                    key={procedure.id}
                    href={`/${locale}/zabiegi/${procedure.slug}`}
                    className="panel-glass-hover rounded-2xl p-6 border border-border/30 block group"
                  >
                    {procedure.imageUrl && (
                      <div className="w-full h-48 rounded-xl overflow-hidden mb-4 bg-muted">
                        <img src={procedure.imageUrl} alt={procedure.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                      </div>
                    )}
                    <h3 className="text-lg font-semibold mb-2">{procedure.name}</h3>
                    {procedure.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{procedure.description}</p>
                    )}
                    <div className="flex items-center justify-between">
                      {procedure.price > 0 && (
                        <span className="text-primary font-semibold">
                          {procedure.priceText || `od ${procedure.price.toLocaleString('pl-PL')} PLN`}
                        </span>
                      )}
                      {procedure.durationMinutes && (
                        <span className="text-xs text-muted-foreground">{procedure.durationMinutes} min</span>
                      )}
                    </div>
                  </Link>
                ))}
            </div>
          </div>
        ))}

        {procedures.filter((p) => !p.category).length > 0 && (
          <div className="mb-12">
            <h2 className="text-2xl font-semibold mb-6 text-primary">Inne zabiegi</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {procedures.filter((p) => !p.category).map((procedure) => (
                <Link key={procedure.id} href={`/${locale}/zabiegi/${procedure.slug}`} className="panel-glass-hover rounded-2xl p-6 border border-border/30 block">
                  <h3 className="text-lg font-semibold mb-2">{procedure.name}</h3>
                  {procedure.description && <p className="text-sm text-muted-foreground line-clamp-2">{procedure.description}</p>}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
