import { useState, useEffect } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export interface NewsArticlePublic {
    id: number;
    title: string;
    slug: string;
    excerpt?: string;
    content: string;
    image_url?: string;
    author_name?: string;
    is_published: number;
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

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const res = await fetch(
                    `${API_BASE_URL}/news?page=${page}&limit=${limit}&published_only=true`
                );
                const data = await res.json();
                if (data.success) {
                    setArticles(data.data || []);
                    setTotal(data.pagination?.total || 0);
                    setTotalPages(data.pagination?.totalPages || 0);
                } else {
                    setError(data.error || 'Failed to load news');
                }
            } catch (err) {
                console.error('Failed to fetch news:', err);
                setError('Failed to load news');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [page, limit]);

    return { articles, loading, error, total, totalPages };
}
