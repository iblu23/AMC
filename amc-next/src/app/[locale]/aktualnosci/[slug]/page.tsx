'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Calendar, User } from 'lucide-react';

interface NewsArticle {
    id: number;
    title: string;
    slug: string;
    excerpt: string | null;
    content: string;
    image_url: string | null;
    author_id: number | null;
    is_published: number;
    published_at: string | null;
    created_at: string;
    author?: { name: string } | null;
}

export default function NewsDetailPage() {
    const params = useParams();
    const slug = params.slug as string;
    const locale = useLocale();
    const t = useTranslations();
    const [article, setArticle] = useState<NewsArticle | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch(`/api/news/${slug}?lang=${locale}`)
            .then((r) => r.json())
            .then((d) => {
                if (d.success) setArticle(d.data);
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [slug, locale]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-pulse text-muted-foreground">Ładowanie...</div>
            </div>
        );
    }

    if (!article) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center gap-4">
                <h1 className="text-2xl font-semibold">{t('errors.notFound')}</h1>
                <Link
                    href={`/${locale}/aktualnosci`}
                    className="text-primary hover:underline flex items-center gap-2"
                >
                    <ArrowLeft className="w-4 h-4" />
                    {t('nav.news')}
                </Link>
            </div>
        );
    }

    return (
        <article className="py-32 relative z-10">
            <div className="container mx-auto px-4 max-w-4xl">
                <Link
                    href={`/${locale}/aktualnosci`}
                    className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors mb-8"
                >
                    <ArrowLeft className="w-4 h-4" />
                    {t('nav.news')}
                </Link>

                {article.image_url && (
                    <div className="relative w-full aspect-video rounded-2xl overflow-hidden mb-8">
                        <Image
                            src={article.image_url}
                            alt={article.title}
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 100vw, 800px"
                        />
                    </div>
                )}

                <div className="flex items-center gap-4 text-sm text-muted-foreground mb-6">
                    {article.published_at && (
                        <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {new Date(article.published_at).toLocaleDateString(locale, {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                            })}
                        </span>
                    )}
                    {article.author && (
                        <span className="flex items-center gap-1">
                            <User className="w-4 h-4" />
                            {article.author.name}
                        </span>
                    )}
                </div>

                <h1 className="text-3xl md:text-4xl lg:text-5xl font-semibold mb-6">
                    {article.title}
                </h1>

                {article.excerpt && (
                    <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
                        {article.excerpt}
                    </p>
                )}

                <div
                    className="prose prose-lg max-w-none dark:prose-invert prose-headings:text-foreground prose-p:text-foreground/80 prose-a:text-primary"
                    dangerouslySetInnerHTML={{ __html: article.content }}
                />
            </div>
        </article>
    );
}
