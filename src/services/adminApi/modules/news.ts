import type { AdminApiRequestClient } from '../core/types';
import type { NewsArticle } from '../types';

export const createNewsModule = (client: Pick<AdminApiRequestClient, 'request'>) => ({
    getNews(page = 1, limit = 10, publishedOnly = false, lang?: string) {
        const params = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString(),
            published_only: publishedOnly.toString(),
        });
        if (lang && lang !== 'pl') params.append('lang', lang);
        return client.request<NewsArticle[]>(`/news?${params}`);
    },

    getNewsArticle(slug: string, lang?: string) {
        const params = lang && lang !== 'pl' ? `?lang=${lang}` : '';
        return client.request<NewsArticle>(`/news/${slug}${params}`);
    },

    createNews(data: FormData) {
        return client.request<NewsArticle>('/news', { method: 'POST', body: data });
    },

    updateNews(id: number, data: FormData) {
        return client.request<NewsArticle>(`/news/${id}`, { method: 'PUT', body: data });
    },

    deleteNews(id: number) {
        return client.request<void>(`/news/${id}`, { method: 'DELETE' });
    },
});
