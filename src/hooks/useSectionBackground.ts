import { useState, useEffect } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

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
                const res = await fetch(`${API_BASE_URL}/section-backgrounds/${pageKey}`);
                const data = await res.json();
                if (data.success && data.data) {
                    const url = data.data.url;
                    setBackgroundUrl(url.startsWith('/') ? url : `/${url}`);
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
