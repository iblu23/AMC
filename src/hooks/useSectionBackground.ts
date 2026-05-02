import { useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';
import { fetchWithRetry } from '../utils/fetchWithRetry';
import { resolveMediaUrl } from '../utils/mediaUrl';

export interface SectionBackgroundPublic {
    id: number;
    page_key: string;
    url: string;
    width?: number;
    height?: number;
}

export interface UseSectionBackgroundOptions {
    /**
     * Server-rendered background URL (already resolved/normalized). When
     * non-null, the hook short-circuits: no client fetch is issued and
     * `backgroundUrl` is seeded directly from this value. This avoids a
     * redundant `/api/section-backgrounds/:pageKey` round-trip on routes
     * (e.g. `/cennik`) that already obtain the URL via the server-side
     * orchestrator.
     */
    initialBackgroundUrl?: string | null;
}

export function useSectionBackground(
    pageKey: string,
    options: UseSectionBackgroundOptions = {}
) {
    const { initialBackgroundUrl = null } = options;
    const seededUrl = initialBackgroundUrl ? resolveMediaUrl(initialBackgroundUrl) : null;
    const [backgroundUrl, setBackgroundUrl] = useState<string | null>(seededUrl);
    const [loading, setLoading] = useState<boolean>(seededUrl === null);

    useEffect(() => {
        if (!pageKey) return;
        // SSR already provided a usable URL — skip the client round-trip
        // entirely. The intro hero is paint-critical, so removing this
        // redundant fetch saves a request on cold navigation without
        // changing what the user sees.
        if (seededUrl) return;

        let cancelled = false;
        const load = async () => {
            try {
                const response = await fetchWithRetry(() =>
                    adminApi.getSectionBackground(pageKey)
                );
                if (cancelled) return;
                if (response.data) {
                    setBackgroundUrl(resolveMediaUrl(response.data.url));
                } else {
                    setBackgroundUrl(null);
                }
            } catch {
                if (cancelled) return;
                setBackgroundUrl(null);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        load();

        return () => {
            cancelled = true;
        };
    }, [pageKey, seededUrl]);

    return { backgroundUrl, loading };
}
