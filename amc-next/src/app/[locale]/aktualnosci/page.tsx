'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import Image from 'next/image';

interface NewsArticle {
    id: number;
    title: string;
    slug: string;
    excerpt: string | null;
    content: string;
    image_url: string | null;
    author_name: string | null;
    published_at: string | null;
}

export default function NewsPage() {
    const t = useTranslations();
    const [news, setNews] = useState<NewsArticle[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    useEffect(() => {
        setLoading(true);
        fetch(`/api/news?page=${page}&limit=9&published_only=true`)
            .then((res) => res.json())
            .then((data) => {
                if (data.success) {
                    setNews(data.data);
                    setTotalPages(data.pagination?.totalPages || 1);
                }
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [page]);

    return (
        <main className="relative z-10 py-20">
            <div className="container mx-auto px-4">
                <div className="text-center mb-16">
                    <p className="text-sm uppercase tracking-[0.3em] text-primary/80 mb-4">
                        {t('nav.news')}
                    </p>
                    <h1 className="text-4xl md:text-5xl font-semibold">{t('nav.news')}</h1>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="animate-pulse rounded-2xl bg-muted/30 h-80" />
                        ))}
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {news.map((article) => (
                                <article
                                    key={article.id}
                                    className="panel-glass-hover rounded-2xl overflow-hidden border border-border/30"
                                >
                                    {article.image_url && (
                                        <div className="relative h-48 w-full">
                                            <Image
                                                src={article.image_url}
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
                                            {article.author_name && (
                                                <span>{article.author_name}</span>
                                            )}
                                            {article.published_at && (
                                                <time>
                                                    {new Date(
                                                        article.published_at
                                                    ).toLocaleDateString('pl-PL')}
                                                </time>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>

                        {totalPages > 1 && (
                            <div className="flex justify-center gap-2 mt-12">
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                                    <button
                                        key={p}
                                        onClick={() => setPage(p)}
                                        className={`w-10 h-10 rounded-full text-sm font-semibold transition-all ${
                                            page === p
                                                ? 'bg-primary text-primary-foreground'
                                                : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                                        }`}
                                    >
                                        {p}
                                    </button>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </main>
    );
}
