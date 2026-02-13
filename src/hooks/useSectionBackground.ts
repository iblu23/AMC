import { useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';
import { fetchWithRetry } from '../utils/fetchWithRetry';

export interface SectionBackgroundPublic {
    id: number;
    page_key: string;
    url: string;
    width?: number;
    height?: number;
}

export function useSectionBackground(pageKey: string) {
    const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!pageKey) return;
        const load = async () => {
            try {
                const response = await fetchWithRetry(() => adminApi.getSectionBackground(pageKey));
                if (response.data) {
                    const url = response.data.url;
                    // Local URLs start with / ; Vercel Blob URLs are already absolute
                    setBackgroundUrl(
                        url.startsWith('/') || url.startsWith('http') ? url : `/${url}`
                    );
                } else {
                    setBackgroundUrl(null);
                }
            } catch {
                setBackgroundUrl(null);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [pageKey]);

    return { backgroundUrl, loading };
}
