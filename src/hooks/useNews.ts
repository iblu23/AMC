import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../services/adminApi';
import { fetchWithRetry } from '../utils/fetchWithRetry';

export interface NewsArticlePublic {
    id: number;
    title: string;
    slug: string;
    excerpt?: string;
    content: string;
    image_url?: string;
    author_name?: string;
    is_published: boolean;
    published_at?: string;
    created_at: string;
    updated_at: string;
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
                setArticles((response.data as NewsArticlePublic[]) || []);
                setTotal(response.pagination?.total || 0);
                setTotalPages(response.pagination?.totalPages || 0);
            } catch (err) {
                console.error('Failed to fetch news:', err);
                setError('Failed to load news');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [page, limit, lang]);

    return { articles, loading, error, total, totalPages };
}
