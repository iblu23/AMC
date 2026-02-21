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
  const article = await prisma.news.findUnique({ where: { slug } });
  if (!article) return {};
  return buildPageMetadata({ locale, path: `aktualnosci/${slug}`, title: article.title, description: article.excerpt || article.title, image: article.imageUrl || undefined });
}

export default async function NewsDetailPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  const article = await prisma.news.findUnique({ where: { slug }, include: { author: { select: { name: true, imageUrl: true } } } });
  if (!article || article.isPublished !== 1) notFound();

  return (
    <main className="relative z-10 py-20">
      <div className="container mx-auto px-4 max-w-3xl">
        <nav className="mb-8 text-sm text-muted-foreground">
          <Link href={`/${locale}`} className="hover:text-primary">{t('nav.home')}</Link>
          <span className="mx-2">/</span>
          <Link href={`/${locale}/aktualnosci`} className="hover:text-primary">{t('nav.news')}</Link>
          <span className="mx-2">/</span>
          <span className="text-foreground line-clamp-1">{article.title}</span>
        </nav>

        {article.imageUrl && (
          <div className="w-full h-64 md:h-96 rounded-2xl overflow-hidden mb-8 bg-muted">
            <img src={article.imageUrl} alt={article.title} className="w-full h-full object-cover" />
          </div>
        )}

        <h1 className="text-3xl md:text-4xl font-semibold mb-4">{article.title}</h1>

        <div className="flex items-center gap-4 mb-8 text-sm text-muted-foreground">
          {article.author && <span>{article.author.name}</span>}
          {article.publishedAt && <time>{new Date(article.publishedAt).toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' })}</time>}
        </div>

        <div className="prose prose-lg max-w-none" dangerouslySetInnerHTML={{ __html: article.content }} />

        <div className="mt-12 text-center">
          <Link href={`/${locale}/aktualnosci`} className="text-primary font-semibold hover:underline">
            ← {t('nav.news')}
          </Link>
        </div>
      </div>
    </main>
  );
}
