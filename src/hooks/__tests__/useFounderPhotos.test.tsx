import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FounderPhoto } from '../../services/adminApi';
import { useFounderPhotos } from '../useFounderPhotos';

const getFounderPhotosMock = vi.fn();

vi.mock('../../services/adminApi', () => ({
    adminApi: {
        getFounderPhotos: (...args: unknown[]) => getFounderPhotosMock(...args),
    },
}));

vi.mock('../../utils/fetchWithRetry', () => ({
    fetchWithRetry: (callback: () => Promise<unknown>) => callback(),
}));

function HookProbe() {
    const { photos, loading } = useFounderPhotos();

    return <div data-loading={String(loading)} data-count={String(photos.length)} />;
}

describe('useFounderPhotos', () => {
    beforeEach(() => {
        getFounderPhotosMock.mockReset();
    });

    it('keeps SSR output deterministic even when the client cache is already warm', async () => {
        const photos: FounderPhoto[] = [
            {
                id: 1,
                staff_id: null,
                display_name: 'Founder portrait',
                display_title: 'Founder',
                filename: 'founder.jpg',
                original_name: 'founder.jpg',
                url: '/uploads/founder.jpg',
                thumbnail_url: null,
                original_url: null,
                webp_url: null,
                avif_url: null,
                storage_folder: null,
                alt_text: 'Founder portrait',
                caption: null,
                order_index: 0,
                is_featured: 1,
                is_active: 1,
                size: null,
                mime_type: null,
                width: null,
                height: null,
                created_at: '',
                updated_at: '',
            },
            {
                id: 2,
                staff_id: null,
                display_name: 'Inactive portrait',
                display_title: 'Founder',
                filename: 'inactive.jpg',
                original_name: 'inactive.jpg',
                url: '/uploads/inactive.jpg',
                thumbnail_url: null,
                original_url: null,
                webp_url: null,
                avif_url: null,
                storage_folder: null,
                alt_text: 'Inactive portrait',
                caption: null,
                order_index: 1,
                is_featured: 0,
                is_active: 0,
                size: null,
                mime_type: null,
                width: null,
                height: null,
                created_at: '',
                updated_at: '',
            },
        ];

        getFounderPhotosMock.mockResolvedValue({ data: photos });

        const { result, unmount } = renderHook(() => useFounderPhotos());

        expect(result.current.photos).toEqual([]);
        expect(result.current.loading).toBe(true);

        await waitFor(() => {
            expect(result.current.loading).toBe(false);
        });

        expect(result.current.photos).toEqual([photos[0]]);

        unmount();

        const html = renderToString(<HookProbe />);

        expect(html).toContain('data-loading="true"');
        expect(html).toContain('data-count="0"');
    });
});
