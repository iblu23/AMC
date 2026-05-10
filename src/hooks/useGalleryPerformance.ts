'use client';

import { useMemo } from 'react';
import { useHardwareCapabilities, type HardwareTier } from './useHardwareCapabilities';

export interface GalleryPerformanceConfig {
    shouldShowCarousel: boolean;
    maxVisibleImages: number;
    animationDurationScale: number;
    useGlassmorphism: boolean;
    loadingStrategy: 'eager' | 'lazy' | 'progressive' | 'minimal';
    useCssAnimations: boolean;
    imageQualityScale: number;
    enableParallax: boolean;
    gridColumns: { mobile: number; tablet: number; desktop: number };
}

const GALLERY_CONFIG_BY_TIER: Record<HardwareTier, GalleryPerformanceConfig> = {
    high: {
        shouldShowCarousel: true,
        maxVisibleImages: 10,
        animationDurationScale: 1.0,
        useGlassmorphism: true,
        loadingStrategy: 'eager',
        useCssAnimations: false,
        imageQualityScale: 1.0,
        enableParallax: true,
        gridColumns: { mobile: 1, tablet: 2, desktop: 3 },
    },
    mid: {
        shouldShowCarousel: true,
        maxVisibleImages: 10,
        animationDurationScale: 0.8,
        useGlassmorphism: true,
        loadingStrategy: 'lazy',
        useCssAnimations: false,
        imageQualityScale: 0.85,
        enableParallax: false,
        gridColumns: { mobile: 1, tablet: 2, desktop: 3 },
    },
    low: {
        shouldShowCarousel: true,
        maxVisibleImages: 10,
        animationDurationScale: 0.6,
        useGlassmorphism: true,
        loadingStrategy: 'progressive',
        useCssAnimations: true,
        imageQualityScale: 0.7,
        enableParallax: false,
        gridColumns: { mobile: 1, tablet: 2, desktop: 2 },
    },
};

const DEFAULT_CONFIG: GalleryPerformanceConfig = {
    shouldShowCarousel: true,
    maxVisibleImages: 10,
    animationDurationScale: 0.8,
    useGlassmorphism: true,
    loadingStrategy: 'lazy',
    useCssAnimations: false,
    imageQualityScale: 0.85,
    enableParallax: false,
    gridColumns: { mobile: 1, tablet: 2, desktop: 3 },
};

export function useGalleryPerformance(): GalleryPerformanceConfig {
    const hw = useHardwareCapabilities();

    const config = useMemo(() => {
        if (typeof window === 'undefined') {
            return DEFAULT_CONFIG;
        }
        return GALLERY_CONFIG_BY_TIER[hw.tier] ?? DEFAULT_CONFIG;
    }, [hw.tier]);

    return config;
}

export function useGalleryGridColumns() {
    const config = useGalleryPerformance();

    return {
        getColumns: (isMobile: boolean, isTablet: boolean) => {
            if (isMobile) return config.gridColumns.mobile;
            if (isTablet) return config.gridColumns.tablet;
            return config.gridColumns.desktop;
        },
    };
}

export function useGalleryImageOptimization() {
    const config = useGalleryPerformance();

    return {
        getQuality: (baseQuality: number) => Math.round(baseQuality * config.imageQualityScale),
        shouldUseBlurPlaceholder: config.loadingStrategy !== 'eager',
        getLoadingMode: (): 'eager' | 'lazy' => config.loadingStrategy === 'eager' ? 'eager' : 'lazy',
        shouldPreload: (index: number) => config.loadingStrategy === 'eager' && index < 2,
    };
}