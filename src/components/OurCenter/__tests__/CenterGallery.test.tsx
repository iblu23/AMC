import React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GallerySectionPhoto } from '@/hooks/useGallerySections';
import CenterGallery from '../CenterGallery';

const mockedUseSectionPhotos = vi.fn();

vi.mock('../../../hooks/useGallerySections', () => ({
    useSectionPhotos: (sectionKey: string) => mockedUseSectionPhotos(sectionKey),
}));

vi.mock('../../../utils/responsiveImageUrl', () => ({
    normalizeImageSource: (src: string) => (src.startsWith('/') ? src : `/${src}`),
    buildOptimizedImageUrl: (
        src: string,
        width: number,
        _format?: string,
        _quality?: number,
        transform?: { height?: number; fit?: string }
    ) => `${src.startsWith('/') ? src : `/${src}`}?w=${width}&h=${transform?.height ?? 0}&fit=${transform?.fit ?? 'inside'}`,
}));

vi.mock('framer-motion', () => ({
    motion: {
        div: ({ children, ...props }: { children?: React.ReactNode; [key: string]: unknown }) => (
            <div {...props}>{children}</div>
        ),
        img: (props: React.ImgHTMLAttributes<HTMLImageElement>) =>
            React.createElement('img', props),
    },
    AnimatePresence: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
    useInView: () => true,
}));

describe('CenterGallery', () => {
    beforeEach(() => {
        mockedUseSectionPhotos.mockReset();
    });

    it('keeps the gallery shell mounted while loading and renders photos after data arrives', () => {
        const photos: GallerySectionPhoto[] = [
            {
                id: 1,
                section_key: 'our_center',
                filename: 'one.jpg',
                original_name: 'one.jpg',
                url: 'uploads/one.jpg',
                thumbnail_url: '/uploads/one-thumb.webp',
                original_url: '/uploads/one-original.jpg',
                alt_text: 'Operating room',
                order_index: 0,
                size: 100,
                mime_type: 'image/jpeg',
                created_at: '',
            },
            {
                id: 2,
                section_key: 'our_center',
                filename: 'two.jpg',
                original_name: 'two.jpg',
                url: '/uploads/two.jpg',
                thumbnail_url: '/uploads/two-thumb.webp',
                original_url: '/uploads/two-original.jpg',
                alt_text: 'Recovery room',
                order_index: 1,
                size: 100,
                mime_type: 'image/jpeg',
                created_at: '',
            },
        ];

        mockedUseSectionPhotos
            .mockReturnValueOnce({ photos: [], loading: true, error: null, retry: vi.fn() })
            .mockReturnValueOnce({ photos, loading: false, error: null, retry: vi.fn() });

        const { container, rerender } = render(<CenterGallery />);

        const loadingShell = container.querySelector('[data-bp="center-gallery"]');
        expect(loadingShell).toBeInTheDocument();
        expect(screen.queryByRole('img', { name: /Operating room/i })).not.toBeInTheDocument();

        rerender(<CenterGallery />);

        expect(container.querySelector('[data-bp="center-gallery"]')).toBe(loadingShell);
        expect(screen.getByRole('img', { name: /Operating room/i })).toHaveAttribute(
            'src',
            '/uploads/one-original.jpg?w=800&h=600&fit=cover'
        );
        expect(screen.getByRole('img', { name: /Recovery room/i })).toHaveAttribute(
            'src',
            '/uploads/two-original.jpg?w=400&h=300&fit=cover'
        );
    });
});
