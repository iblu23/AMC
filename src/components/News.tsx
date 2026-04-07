import { getLocale } from 'next-intl/server';
import { headers } from 'next/headers';
import NewsClient from './NewsClient';
import {
    normalizeContentImageSources,
    normalizeImageUrl,
    type NewsArticlePublic,
} from '@/lib/newsContent';

type NewsApiPayload = {
    success?: boolean;
    data?: NewsArticlePublic[];
};

function normalizeArticle(article: NewsArticlePublic): NewsArticlePublic {
    const normalizedContent = normalizeContentImageSources(article.content || '');
    const normalizedExcerpt = article.excerpt?.trim()
        ? article.excerpt
        : normalizedContent
              .replace(/<[^>]+>/g, '')
              .trim()
              .slice(0, 220);

    return {
        ...article,
        content: normalizedContent,
        excerpt: normalizedExcerpt,
        image_url: normalizeImageUrl(article.image_url),
    };
}

async function resolveBaseUrl(): Promise<string> {
    const requestHeaders = await headers();
    const host = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host');
    const protocol = requestHeaders.get('x-forwarded-proto') ?? 'http';

    if (!host) {
        return process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
    }

    return `${protocol}://${host}`;
}

async function getInitialNews(): Promise<NewsArticlePublic[]> {
    try {
        const locale = await getLocale();
        const langParam = locale && locale !== 'pl' ? `&lang=${locale}` : '';
        const baseUrl = await resolveBaseUrl();
        const response = await fetch(
            `${baseUrl}/api/news?page=1&limit=10&published=true${langParam}`,
            {
                next: { revalidate: 300, tags: ['news-public'] },
            }
        );

        if (!response.ok) {
            return [];
        }

        const payload = (await response.json()) as NewsApiPayload;
        if (!payload.success || !Array.isArray(payload.data)) {
            return [];
        }

        return payload.data.map(normalizeArticle);
    } catch {
        return [];
    }
}

export default async function News() {
    const initialArticles = await getInitialNews();
    return <NewsClient initialArticles={initialArticles} />;
}
