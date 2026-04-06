import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Hero from '../Hero';

const performanceModeState: {
    prefersReducedMotion: boolean;
    isMobile: boolean;
    isLowPower: boolean;
    animationLevel: 'full' | 'reduced' | 'minimal';
    shouldReduceAnimations: boolean;
    shouldDisable3D: boolean;
    shouldUseSimpleEffects: boolean;
    isMobilePremium: boolean;
} = {
    prefersReducedMotion: false,
    isMobile: false,
    isLowPower: false,
    animationLevel: 'full',
    shouldReduceAnimations: false,
    shouldDisable3D: false,
    shouldUseSimpleEffects: false,
    isMobilePremium: false,
};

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

vi.mock('../../hooks/useReducedMotion', () => ({
    usePerformanceMode: () => performanceModeState,
}));

vi.mock('../../hooks/useGallerySections', () => ({
    useSectionPhotos: () => ({
        photos: teamPhotosMock,
        loading: false,
        error: null,
        retry: vi.fn(),
    }),
}));

vi.mock('../FuturisticHeroPanel', () => ({
    default: () => <div data-testid="hero-panel">Hero Panel</div>,
}));

vi.mock('../FacialSilhouette', () => ({
    default: () => <div data-testid="hero-silhouette" />,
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

vi.mock('../../utils/browserDetection', () => ({
    isAndroid: () => false,
    isIOS: () => false,
    isTablet: () => false,
    isIPad: () => false,
    isHighDPI: () => false,
    TABLET_BREAKPOINT: 1024,
    BREAKPOINTS: {
        SM: 640,
        MD: 768,
        LG: 1024,
        XL: 1280,
        XXL: 1536,
    },
}));

vi.mock('framer-motion', () => {
    const MotionDiv = ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => {
        const { initial, animate, exit, transition, whileInView, viewport, ...domProps } =
            props as Record<string, unknown>;
        void initial;
        void animate;
        void exit;
        void transition;
        void whileInView;
        void viewport;
        return <div {...(domProps as React.HTMLAttributes<HTMLDivElement>)}>{children}</div>;
    };

    return {
        motion: {
            div: MotionDiv,
        },
        AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    };
});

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

describe('Hero team carousel mobile and desktop rendering', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.stubGlobal('IntersectionObserver', IntersectionObserverMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.useRealTimers();
        performanceModeState.isMobile = false;
        performanceModeState.isLowPower = false;
        performanceModeState.shouldReduceAnimations = false;
        performanceModeState.animationLevel = 'full';
        vi.clearAllMocks();
    });

    it('renders desktop team carousel after deferred reveal window', async () => {
        render(<Hero />);

        expect(screen.queryByText('home.team.label')).toBeNull();

        await act(async () => {
            vi.advanceTimersByTime(2600);
        });

        expect(screen.getByText('home.team.label')).toBeTruthy();

        const image = screen.getByRole('img', { name: 'Team photo 1' });
        expect(image.getAttribute('loading')).toBe('eager');
        expect(image.getAttribute('fetchpriority')).toBe('high');
    });

    it('renders mobile team carousel after mobile defer window with non-priority image loading', async () => {
        performanceModeState.isMobile = true;
        performanceModeState.animationLevel = 'reduced';
        performanceModeState.shouldReduceAnimations = true;

        render(<Hero />);

        expect(screen.queryByText('home.team.label')).toBeNull();

        await act(async () => {
            vi.advanceTimersByTime(4300);
        });

        expect(screen.getByText('home.team.label')).toBeTruthy();

        const image = screen.getByRole('img', { name: 'Team photo 1' });
        expect(image.getAttribute('loading')).toBe('lazy');
        expect(image.getAttribute('fetchpriority')).toBe('auto');
    });
});
