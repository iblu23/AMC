import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { logger } from '@/lib/client-logger';
import { adminApi } from '../services/adminApi';
import { fetchWithRetry } from '../utils/fetchWithRetry';

export interface NewsArticlePublic {
    id: number;
    title: string;
    slug: string;
    excerpt?: string;
    content: string;
    image_url?: string;
    image_alt?: string;
    author_id?: number;
    author_name?: string;
    is_published: boolean;
    published_at?: string;
    created_at: string;
    updated_at: string;
}

interface LegacyBlockContent {
    text?: string;
    url?: string;
    alt?: string;
    caption?: string;
    label?: string;
}

interface LegacyBlock {
    type?: string;
    content?: LegacyBlockContent;
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function legacyBlocksToHtml(rawContent: string): string {
    try {
        const parsed = JSON.parse(rawContent);
        if (!Array.isArray(parsed)) return rawContent;

        return (parsed as LegacyBlock[])
            .map((block) => {
                if (!block?.type || !block.content) return '';

                if (block.type === 'text' && block.content.text) {
                    return `<p>${escapeHtml(block.content.text).replace(/\n/g, '<br/>')}</p>`;
                }

                if (block.type === 'image' && block.content.url) {
                    return `<figure class="article-figure"><img src="${escapeHtml(block.content.url)}" alt="${escapeHtml(block.content.alt || '')}" width="1600" height="900" loading="lazy" decoding="async"/>${block.content.caption ? `<figcaption>${escapeHtml(block.content.caption)}</figcaption>` : ''}</figure>`;
                }

                if (block.type === 'video' && block.content.url) {
                    return `<p><a href="${escapeHtml(block.content.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(block.content.url)}</a></p>`;
                }

                if (block.type === 'cta' && block.content.url) {
                    return `<p><a href="${escapeHtml(block.content.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(block.content.label || block.content.url)}</a></p>`;
                }

                return '';
            })
            .filter(Boolean)
            .join('\n');
    } catch {
        return rawContent;
    }
}

function extractFirstImageSrc(content: string): string | undefined {
    const imgMatch = content.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (imgMatch?.[1]) return imgMatch[1];

    const figureMatch = content.match(/<figure[^>]*>[\s\S]*?<img[^>]+src=["']([^"']+)["']/i);
    return figureMatch?.[1];
}

export function normalizeImageUrl(url: string | undefined): string | undefined {
    if (!url) return undefined;
    const trimmed = url.trim();
    if (!trimmed) return undefined;

    if (trimmed.startsWith('//')) {
        return trimmed;
    }

    if (/^[a-z][a-z\d+\-.]*:/i.test(trimmed)) {
        return trimmed;
    }

    if (trimmed.startsWith('./')) {
        return `/${trimmed.slice(2)}`;
    }

    if (trimmed.startsWith('../')) {
        return `/${trimmed.replace(/^(\.\.\/)+/, '')}`;
    }

    if (trimmed.startsWith('/')) {
        return trimmed;
    }

    return `/${trimmed}`;
}

export function normalizeContentImageSources(content: string): string {
    if (!content) return content;

    if (typeof window === 'undefined') {
        return content.replace(
            /(<img\b[^>]*\bsrc=["'])([^"']+)(["'])/gi,
            (match, prefix: string, src: string, suffix: string) => {
                const normalizedSrc = normalizeImageUrl(src);
                if (!normalizedSrc) {
                    return match;
                }

                return `${prefix}${normalizedSrc}${suffix}`;
            }
        );
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(content, 'text/html');

    doc.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
        const currentSrc = img.getAttribute('src') || '';
        const normalizedSrc = normalizeImageUrl(currentSrc);
        if (normalizedSrc) {
            img.setAttribute('src', normalizedSrc);
        }

        if (!img.getAttribute('loading')) {
            img.setAttribute('loading', 'lazy');
        }
        if (!img.getAttribute('decoding')) {
            img.setAttribute('decoding', 'async');
        }

        const hasWidth = img.hasAttribute('width');
        const hasHeight = img.hasAttribute('height');
        if (!hasWidth || !hasHeight) {
            if (img.closest('.news-gallery-item')) {
                img.setAttribute('width', '1200');
                img.setAttribute('height', '1200');
            } else if (img.closest('figure.article-figure') || img.closest('figure')) {
                img.setAttribute('width', '1600');
                img.setAttribute('height', '900');
            }
        }
    });

    doc.querySelectorAll<HTMLIFrameElement>('iframe').forEach((iframe, index) => {
        if (!iframe.getAttribute('loading')) {
            iframe.setAttribute('loading', 'lazy');
        }
        if (!iframe.getAttribute('width')) {
            iframe.setAttribute('width', '560');
        }
        if (!iframe.getAttribute('height')) {
            iframe.setAttribute('height', '315');
        }
        if (!iframe.getAttribute('title')) {
            iframe.setAttribute('title', `Embedded content ${index + 1}`);
        }
    });

    return doc.body.innerHTML;
}

function normalizeArticle(article: NewsArticlePublic): NewsArticlePublic {
    const normalizedContent = normalizeContentImageSources(
        legacyBlocksToHtml(article.content || '')
    );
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
        image_url:
            normalizeImageUrl(article.image_url) ||
            normalizeImageUrl(extractFirstImageSrc(normalizedContent)),
        is_published: Boolean(article.is_published),
    };
}

export function useNews(page = 1, limit = 50) {
    const [articles, setArticles] = useState<NewsArticlePublic[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const { i18n } = useTranslation();
    const lang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await fetchWithRetry(() =>
                    adminApi.getNews(page, limit, true, lang)
                );
                const data = ((response.data as NewsArticlePublic[]) || []).map(normalizeArticle);
                setArticles(data);
                setTotal(response.pagination?.total || 0);
                setTotalPages(response.pagination?.totalPages || 0);
            } catch (err) {
                logger.error('Failed to fetch news:', { error: err });
                setError('Failed to load news');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [page, limit, lang]);

    return { articles, loading, error, total, totalPages };
}
