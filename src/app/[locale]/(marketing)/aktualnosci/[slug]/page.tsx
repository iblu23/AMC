/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { query } from '@/db/drizzle';
import { generatePageMetadata } from '@/lib/generatePageMetadata';

export const revalidate = 300;

interface NewsSeoMetadata {
    seoTitle?: string;
    metaDescription?: string;
    focusKeyword?: string;
}

interface NewsDetailRow {
    title: string;
    slug: string;
    excerpt: string | null;
    content: string;
    image_url: string | null;
    image_alt: string | null;
    seo_metadata: NewsSeoMetadata | string | null;
    published_at: string | null;
    updated_at: string;
}

function toSeoMetadata(value: NewsDetailRow['seo_metadata']): NewsSeoMetadata {
    if (!value) return {};
    if (typeof value === 'string') {
        try {
            return JSON.parse(value) as NewsSeoMetadata;
        } catch {
            return {};
        }
    }
    return value;
}

async function getNewsBySlug(slug: string): Promise<NewsDetailRow | null> {
    const { rows } = await query<NewsDetailRow>(
        `SELECT title, slug, excerpt, content, image_url, image_alt, seo_metadata, published_at, updated_at
         FROM news
         WHERE is_published = 1 AND slug = $1
         LIMIT 1`,
        [slug]
    );

    return rows[0] ?? null;
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
    const { locale, slug } = await params;
    const article = await getNewsBySlug(slug);

    if (!article) {
        return generatePageMetadata({
            title: 'Aktualność',
            description: 'Artykuł',
            canonical: `/aktualnosci/${slug}`,
            noIndex: true,
            locale,
        });
    }

    const seo = toSeoMetadata(article.seo_metadata);

    return generatePageMetadata({
        title: seo.seoTitle || article.title,
        description: seo.metaDescription || article.excerpt || article.title,
        canonical: `/aktualnosci/${article.slug}`,
        keywords: seo.focusKeyword ? [seo.focusKeyword] : [],
        image: article.image_url || undefined,
        imageAlt: article.image_alt || article.title,
        type: 'article',
        medical: {
            contentType: 'MedicalArticle',
            reviewedBy: 'Art Medical Center',
        },
        locale,
    });
}

export default async function NewsDetailPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const article = await getNewsBySlug(slug);

    if (!article) {
        notFound();
    }

    return (
        <div className="pt-32 pb-24 min-h-screen">
            <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
                    {article.title}
                </h1>
                {article.published_at ? (
                    <p className="mt-3 text-sm text-foreground/60">
                        {new Date(article.published_at).toLocaleDateString('pl-PL')}
                    </p>
                ) : null}
                {article.excerpt ? (
                    <p className="mt-6 text-lg leading-relaxed text-foreground/80">
                        {article.excerpt}
                    </p>
                ) : null}
                <div className="mt-8 whitespace-pre-line leading-relaxed text-foreground/85">
                    {article.content}
                </div>
            </article>
        </div>
    );
}
