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
  return buildPageMetadata({ locale, path: 'aktualnosci', title: t('seo.news.title'), description: t('seo.news.description') });
}

export default async function NewsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  const news = await prisma.news.findMany({
    where: { isPublished: 1 },
    orderBy: { publishedAt: 'desc' },
    include: { author: { select: { name: true } } },
  });

  return (
    <main className="relative z-10 py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-semibold mb-4">{t('nav.news')}</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {news.map((article) => (
            <Link key={article.id} href={`/${locale}/aktualnosci/${article.slug}`} className="panel-glass-hover rounded-2xl overflow-hidden border border-border/30 block group">
              {article.imageUrl && (
                <div className="w-full h-48 overflow-hidden bg-muted">
                  <img src={article.imageUrl} alt={article.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                </div>
              )}
              <div className="p-6">
                <h2 className="text-lg font-semibold mb-2 line-clamp-2">{article.title}</h2>
                {article.excerpt && <p className="text-sm text-muted-foreground line-clamp-3 mb-3">{article.excerpt}</p>}
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  {article.author && <span>{article.author.name}</span>}
                  {article.publishedAt && <time>{new Date(article.publishedAt).toLocaleDateString(locale)}</time>}
                </div>
              </div>
            </Link>
          ))}
        </div>
        {news.length === 0 && (
          <p className="text-center text-muted-foreground py-12">Brak aktualności do wyświetlenia.</p>
        )}
      </div>
    </main>
  );
}
