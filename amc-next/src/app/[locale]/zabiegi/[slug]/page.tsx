import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildPageMetadata } from '@/lib/seo';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

interface Props { params: Promise<{ locale: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const procedure = await prisma.procedure.findUnique({ where: { slug } });
  if (!procedure) return {};
  return buildPageMetadata({
    locale,
    path: `zabiegi/${slug}`,
    title: procedure.name,
    description: procedure.description || `${procedure.name} - Art Medical Center Szczecin`,
    image: procedure.imageUrl || undefined,
  });
}

export default async function ProcedureDetailPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  const procedure = await prisma.procedure.findUnique({
    where: { slug },
    include: {
      steps: { orderBy: { orderIndex: 'asc' }, include: { image: true } },
      service: true,
    },
  });

  if (!procedure || procedure.isActive !== 1) notFound();

  return (
    <main className="relative z-10 py-20">
      <div className="container mx-auto px-4 max-w-4xl">
        <nav className="mb-8 text-sm text-muted-foreground">
          <Link href={`/${locale}`} className="hover:text-primary">{t('nav.home')}</Link>
          <span className="mx-2">/</span>
          <Link href={`/${locale}/zabiegi`} className="hover:text-primary">{t('nav.procedures')}</Link>
          <span className="mx-2">/</span>
          <span className="text-foreground">{procedure.name}</span>
        </nav>

        {procedure.imageUrl && (
          <div className="w-full h-64 md:h-96 rounded-2xl overflow-hidden mb-8 bg-muted">
            <img src={procedure.imageUrl} alt={procedure.name} className="w-full h-full object-cover" />
          </div>
        )}

        <h1 className="text-4xl md:text-5xl font-semibold mb-4">{procedure.name}</h1>

        <div className="flex flex-wrap gap-4 mb-8">
          {procedure.category && (
            <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">{procedure.category}</span>
          )}
          {procedure.price > 0 && (
            <span className="px-3 py-1 bg-warm/10 text-warm rounded-full text-sm font-medium">
              {procedure.priceText || `od ${procedure.price.toLocaleString('pl-PL')} PLN`}
            </span>
          )}
          {procedure.durationMinutes && (
            <span className="px-3 py-1 bg-muted text-muted-foreground rounded-full text-sm">{procedure.durationMinutes} min</span>
          )}
        </div>

        {procedure.description && (
          <div className="prose prose-lg max-w-none mb-12">
            <p className="text-muted-foreground leading-relaxed">{procedure.description}</p>
          </div>
        )}

        {procedure.requirements && (
          <div className="mb-12 p-6 rounded-2xl border border-border/30 bg-card/50">
            <h2 className="text-xl font-semibold mb-3">Wymagania</h2>
            <p className="text-muted-foreground">{procedure.requirements}</p>
          </div>
        )}

        {procedure.steps.length > 0 && (
          <div className="mb-12">
            <h2 className="text-2xl font-semibold mb-6">Przebieg zabiegu</h2>
            <div className="space-y-6">
              {procedure.steps.map((step, index) => (
                <div key={step.id} className="flex gap-4 p-4 rounded-xl border border-border/20">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    {step.title && <h3 className="font-semibold mb-1">{step.title}</h3>}
                    {step.instructions && <p className="text-sm text-muted-foreground">{step.instructions}</p>}
                    {step.image && (
                      <img src={step.image.url} alt={step.image.altText || step.title || ''} className="mt-3 rounded-lg max-h-48 object-cover" loading="lazy" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="text-center mt-12">
          <Link
            href={`/${locale}/konsultacja`}
            className="inline-flex items-center justify-center px-10 py-4 bg-primary text-primary-foreground rounded-full font-semibold text-lg shadow-primary hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5"
          >
            {t('buttons.bookConsultation')}
          </Link>
        </div>
      </div>
    </main>
  );
}
