import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Metadata } from 'next';
import Image from 'next/image';
import { Suspense } from 'react';
import { prisma } from '@/lib/prisma';
import { NewsPagination } from '@/components/news/NewsPagination';

export const revalidate = 600;

const ITEMS_PER_PAGE = 9;

interface Props {
    params: Promise<{ locale: string }>;
    searchParams: Promise<{ page?: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale });

    return {
        title: t('nav.news'),
        description:
            'Aktualności i artykuły z Art Medical Center Szczecin — nowości z medycyny estetycznej i chirurgii plastycznej.',
        alternates: {
            canonical: `/${locale}/aktualnosci`,
            languages: {
                pl: '/pl/aktualnosci',
                en: '/en/aktualnosci',
                de: '/de/aktualnosci',
            },
        },
    };
}

export default async function NewsPage({ params, searchParams }: Props) {
    const { locale } = await params;
    const { page: pageParam } = await searchParams;
    setRequestLocale(locale);
    const t = await getTranslations({ locale });

    const currentPage = Math.max(1, parseInt(pageParam || '1', 10) || 1);

    let news: {
        id: number;
        title: string;
        slug: string;
        excerpt: string | null;
        imageUrl: string | null;
        publishedAt: Date | null;
        authorName: string | null;
    }[] = [];
    let totalPages = 1;

    try {
        const totalCount = await prisma.news.count({ where: { isPublished: 1 } });
        totalPages = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE));

        const rawNews = await prisma.news.findMany({
            where: { isPublished: 1 },
            orderBy: { publishedAt: 'desc' },
            skip: (currentPage - 1) * ITEMS_PER_PAGE,
            take: ITEMS_PER_PAGE,
        });

        // Resolve author names via separate query for type safety
        const authorIds = [...new Set(rawNews.map((n) => n.authorId).filter(Boolean))] as number[];
        const authors =
            authorIds.length > 0
                ? await prisma.staff.findMany({
                      where: { id: { in: authorIds } },
                      select: { id: true, name: true },
                  })
                : [];
        const authorMap = new Map(authors.map((a) => [a.id, a.name]));

        news = rawNews.map((n) => ({
            id: n.id,
            title: n.title,
            slug: n.slug,
            excerpt: n.excerpt,
            imageUrl: n.imageUrl,
            publishedAt: n.publishedAt,
            authorName: n.authorId ? (authorMap.get(n.authorId) ?? null) : null,
        }));
    } catch {
        // DB may not be available during build
    }

    return (
        <main className="relative z-10 py-20">
            <div className="container mx-auto px-4">
                <div className="text-center mb-16">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4">
                        {t('nav.news')}
                    </p>
                    <h1 className="text-4xl md:text-5xl font-semibold">{t('nav.news')}</h1>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {news.map((article) => (
                        <article
                            key={article.id}
                            className="panel-glass-hover rounded-2xl overflow-hidden border border-border/30"
                        >
                            {article.imageUrl && (
                                <div className="relative h-48 w-full">
                                    <Image
                                        src={article.imageUrl}
                                        alt={article.title}
                                        fill
                                        className="object-cover"
                                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                    />
                                </div>
                            )}
                            <div className="p-6">
                                <h3 className="text-lg font-semibold mb-2 line-clamp-2">
                                    {article.title}
                                </h3>
                                {article.excerpt && (
                                    <p className="text-sm text-muted-foreground line-clamp-3 mb-4">
                                        {article.excerpt}
                                    </p>
                                )}
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    {article.authorName && <span>{article.authorName}</span>}
                                    {article.publishedAt && (
                                        <time
                                            dateTime={article.publishedAt.toISOString()}
                                        >
                                            {article.publishedAt.toLocaleDateString('pl-PL')}
                                        </time>
                                    )}
                                </div>
                            </div>
                        </article>
                    ))}
                </div>

                {totalPages > 1 && (
                    <Suspense fallback={null}>
                        <NewsPagination
                            currentPage={currentPage}
                            totalPages={totalPages}
                        />
                    </Suspense>
                )}
            </div>
        </main>
    );
}
