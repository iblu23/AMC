import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TeamPhotosCarousel } from '../TeamPhotosCarousel';

const teamPhotosMock = [
    {
        id: 1,
        url: '/uploads/team-photo-1.jpg',
        alt_text: 'Team photo 1',
        width: 1200,
        height: 800,
    },
    {
        id: 2,
        url: '/uploads/team-photo-2.jpg',
        alt_text: 'Team photo 2',
        width: 1200,
        height: 800,
    },
];

vi.mock('next/navigation', () => ({
    usePathname: () => '/en',
}));

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, fallback?: string) => fallback || key,
        i18n: {
            resolvedLanguage: 'en',
            language: 'en',
        },
    }),
}));

const responsiveState = { isMobile: false };

vi.mock('../../hooks/useResponsive', () => ({
    useResponsive: () => ({
        isMobile: responsiveState.isMobile,
        isDesktop: true,
        width: 1280,
        height: 800,
    }),
}));

vi.mock('../../hooks/useGalleryPerformance', () => ({
    useGalleryPerformance: () => ({
        shouldShowCarousel: true,
        maxVisibleImages: 6,
        animationDurationScale: 1,
        useGlassmorphism: true,
        loadingStrategy: responsiveState.isMobile ? 'lazy' : 'eager',
        useCssAnimations: false,
        imageQualityScale: 1,
        enableParallax: true,
        gridColumns: { mobile: 1, tablet: 2, desktop: 3 },
    }),
}));

vi.mock('../../hooks/useGallerySections', () => ({
    useSectionPhotos: () => ({
        photos: teamPhotosMock,
        loading: false,
        error: null,
        retry: vi.fn(),
    }),
}));

vi.mock('../../utils/responsiveImageUrl', () => ({
    buildOptimizedImageUrl: (src: string) => `${src}?optimized=1`,
    buildOptimizedSrcSet: (src: string) => `${src} 1x`,
    normalizeImageSource: (src: string) => src,
    getDeviceMediaProfile: () => ({
        widths: [640, 960, 1280],
        sizes: '100vw',
        quality: {
            avif: 56,
            webp: 74,
            jpeg: 82,
        },
    }),
}));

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

describe('TeamPhotosCarousel mobile and desktop rendering', () => {
    const localizeHref = (href: string) => `/en${href}`;

    beforeEach(() => {
        vi.useFakeTimers();
        vi.stubGlobal('IntersectionObserver', IntersectionObserverMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.useRealTimers();
        responsiveState.isMobile = false;
        vi.clearAllMocks();
    });

    it('renders desktop team carousel with priority image loading', async () => {
        responsiveState.isMobile = false;
        render(<TeamPhotosCarousel localizeHref={localizeHref} />);

        await act(async () => {
            vi.advanceTimersByTime(0);
        });

        expect(screen.getByText('home.team.label')).toBeTruthy();

        const image = screen.getByRole('img', { name: 'Team photo 1' });
        expect(image.getAttribute('loading')).toBe('eager');
        expect(image.getAttribute('fetchpriority')).toBe('high');
    });

    it('renders mobile team carousel with non-priority image loading', async () => {
        responsiveState.isMobile = true;

        render(<TeamPhotosCarousel localizeHref={localizeHref} />);

        await act(async () => {
            vi.advanceTimersByTime(0);
        });

        expect(screen.getByText('home.team.label')).toBeTruthy();

        const image = screen.getByRole('img', { name: 'Team photo 1' });
        expect(image.getAttribute('loading')).toBe('lazy');
        expect(image.getAttribute('fetchpriority')).toBe('auto');
    });
});
