import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PhotoGridCarousel from '../PhotoGridCarousel';

const getAllGallerySectionPhotosMock = vi.fn();

vi.mock('../../services/adminApi', () => ({
    adminApi: {
        getAllGallerySectionPhotos: (...args: unknown[]) => getAllGallerySectionPhotosMock(...args),
    },
}));

vi.mock('../../hooks/useReducedMotion', () => ({
    usePerformanceMode: () => ({
        prefersReducedMotion: false,
        isMobile: false,
        isLowPower: false,
        animationLevel: 'full' as const,
        shouldReduceAnimations: false,
        shouldDisable3D: false,
        shouldUseSimpleEffects: false,
    }),
}));

vi.mock('../../utils/fetchWithRetry', () => ({
    fetchWithRetry: (callback: () => Promise<unknown>) => callback(),
}));

vi.mock('../../utils/responsiveImageUrl', () => ({
    buildOptimizedImageUrl: (src: string) => `${src}?optimized=1`,
    buildOptimizedSrcSet: (src: string) => `${src} 1x`,
    normalizeImageSource: (src: string) => src,
}));

class ResizeObserverMock {
    observe() {}
    disconnect() {}
}

class IntersectionObserverMock {
    private readonly callback: IntersectionObserverCallback;

    constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
    }

    observe(target: Element) {
        this.callback(
            [
                {
                    isIntersecting: true,
                    target,
                    intersectionRatio: 1,
                    time: 0,
                    boundingClientRect: target.getBoundingClientRect(),
                    intersectionRect: target.getBoundingClientRect(),
                    rootBounds: null,
                } as IntersectionObserverEntry,
            ],
            this as unknown as IntersectionObserver
        );
    }

    disconnect() {}
    unobserve() {}
    takeRecords() {
        return [];
    }
}

class WorkerMock {
    onmessage: ((event: MessageEvent) => void) | null = null;

    postMessage(payload: { images: Array<{ src: string; width?: number; height?: number }> }) {
        this.onmessage?.({
            data: [
                {
                    rowIndex: 0,
                    images: payload.images,
                    speed: 18,
                    direction: 'left',
                    entryDelay: 0,
                },
            ],
        } as MessageEvent);
    }

    terminate() {}
}

describe('PhotoGridCarousel', () => {
    beforeEach(() => {
        getAllGallerySectionPhotosMock.mockResolvedValue({
            data: [
                {
                    url: '/uploads/team-1.jpg',
                    thumbnail_url: '/uploads/team-1-thumb.webp',
                    alt_text: 'Lead surgeon portrait',
                    width: 1200,
                    height: 900,
                },
                {
                    url: '/uploads/team-2.jpg',
                    alt_text: 'Clinical staff portrait',
                    width: 1000,
                    height: 1200,
                },
            ],
        });

        vi.stubGlobal('ResizeObserver', ResizeObserverMock);
        vi.stubGlobal('IntersectionObserver', IntersectionObserverMock);
        vi.stubGlobal('Worker', WorkerMock);
        vi.stubGlobal(
            'requestAnimationFrame',
            vi.fn(() => 1)
        );
        vi.stubGlobal('cancelAnimationFrame', vi.fn());
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.clearAllMocks();
    });

    it('renders lazy-loaded gallery images with thumbnail and optimizer fallbacks', async () => {
        const { container } = render(<PhotoGridCarousel />);

        await waitFor(() => {
            expect(container.querySelectorAll('.photo-grid-carousel img').length).toBeGreaterThan(
                0
            );
        });

        const images = Array.from(
            container.querySelectorAll<HTMLImageElement>('.photo-grid-carousel img')
        );

        expect(images.length).toBeGreaterThan(0);
        expect(images.every((image) => image.getAttribute('loading') === 'lazy')).toBe(true);
        expect(images.every((image) => image.getAttribute('fetchpriority') === 'low')).toBe(true);
        expect(
            images.some((image) => image.getAttribute('src')?.includes('team-1-thumb.webp'))
        ).toBe(true);
        expect(images.some((image) => image.getAttribute('src')?.includes('optimized=1'))).toBe(
            true
        );
        expect(images.every((image) => Boolean(image.getAttribute('alt')))).toBe(true);
    });
});
