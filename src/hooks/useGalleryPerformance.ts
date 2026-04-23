'use client';

import { useMemo } from 'react';
import { usePerformanceOrchestrator } from '@/lib/performance/usePerformanceOrchestrator';
import type { OrchestratorV2Output } from '@/lib/performance/usePerformanceOrchestrator';

export interface GalleryPerformanceConfig {
  /** Whether to show the carousel at all */
  shouldShowCarousel: boolean;
  /** Maximum number of visible images in carousel */
  maxVisibleImages: number;
  /** Animation duration multiplier (0-1) */
  animationDurationScale: number;
  /** Whether to use glassmorphism effects */
  useGlassmorphism: boolean;
  /** Loading strategy for images */
  loadingStrategy: 'eager' | 'lazy' | 'progressive' | 'minimal';
  /** Whether to use CSS animations instead of Framer Motion */
  useCssAnimations: boolean;
  /** Image quality multiplier (0-1) */
  imageQualityScale: number;
  /** Whether to enable parallax effects */
  enableParallax: boolean;
  /** Grid columns for responsive layout */
  gridColumns: { mobile: number; tablet: number; desktop: number };
}

const GALLERY_CONFIG_BY_QUALITY: Record<string, GalleryPerformanceConfig> = {
  premium: {
    shouldShowCarousel: true,
    maxVisibleImages: 6,
    animationDurationScale: 1.0,
    useGlassmorphism: true,
    loadingStrategy: 'eager',
    useCssAnimations: false,
    imageQualityScale: 1.0,
    enableParallax: true,
    gridColumns: { mobile: 1, tablet: 2, desktop: 3 },
  },
  balanced: {
    shouldShowCarousel: true,
    maxVisibleImages: 4,
    animationDurationScale: 0.8,
    useGlassmorphism: true,
    loadingStrategy: 'lazy',
    useCssAnimations: false,
    imageQualityScale: 0.85,
    enableParallax: false,
    gridColumns: { mobile: 1, tablet: 2, desktop: 3 },
  },
  efficient: {
    shouldShowCarousel: true,
    maxVisibleImages: 3,
    animationDurationScale: 0.6,
    useGlassmorphism: true,
    loadingStrategy: 'progressive',
    useCssAnimations: true,
    imageQualityScale: 0.7,
    enableParallax: false,
    gridColumns: { mobile: 1, tablet: 2, desktop: 2 },
  },
  survival: {
    shouldShowCarousel: false,
    maxVisibleImages: 2,
    animationDurationScale: 0.4,
    useGlassmorphism: false,
    loadingStrategy: 'minimal',
    useCssAnimations: true,
    imageQualityScale: 0.5,
    enableParallax: false,
    gridColumns: { mobile: 1, tablet: 1, desktop: 1 },
  },
};

/**
 * Hook that provides gallery-specific performance configurations
 * based on the Performance Orchestrator's current quality mode.
 * 
 * This hook adapts gallery behavior to device capabilities while
 * maintaining the luxury aesthetic appropriate for AMC's brand.
 */
export function useGalleryPerformance(): GalleryPerformanceConfig {
  const orchestratorOutput = usePerformanceOrchestrator();
  
  const config = useMemo(() => {
    const baseConfig = GALLERY_CONFIG_BY_QUALITY[orchestratorOutput.qualityMode];
    
    // Apply thermal and business insights adjustments
    const thermalAdjusted = {
      ...baseConfig,
      // Reduce animation intensity if thermal governor suggests downshift
      animationDurationScale: orchestratorOutput.businessInsight.fpsDropOffDetected 
        ? baseConfig.animationDurationScale * 0.8 
        : baseConfig.animationDurationScale,
      // Disable glassmorphism on survival mode or if performance is critical
      useGlassmorphism: baseConfig.useGlassmorphism && 
        orchestratorOutput.qualityMode !== 'survival' &&
        !orchestratorOutput.businessInsight.loadDepthIssue,
    };
    
    // Apply delight layer enhancements for premium experiences
    if (orchestratorOutput.delight.tier !== 'none' && orchestratorOutput.qualityMode === 'premium') {
      return {
        ...thermalAdjusted,
        maxVisibleImages: thermalAdjusted.maxVisibleImages + 1,
        animationDurationScale: Math.min(1.0, thermalAdjusted.animationDurationScale * 1.1),
      };
    }
    
    return thermalAdjusted;
  }, [
    orchestratorOutput.qualityMode,
    orchestratorOutput.delight.tier,
    orchestratorOutput.businessInsight.fpsDropOffDetected,
    orchestratorOutput.businessInsight.loadDepthIssue,
  ]);
  
  return config;
}

/**
 * Helper hook for determining responsive grid columns
 * based on current performance configuration and viewport size.
 */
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

/**
 * Helper hook for image optimization parameters
 * based on performance configuration.
 */
export function useGalleryImageOptimization() {
  const config = useGalleryPerformance();
  
  return {
    getQuality: (baseQuality: number) => Math.round(baseQuality * config.imageQualityScale),
    shouldUseBlurPlaceholder: config.loadingStrategy !== 'eager',
    getLoadingMode: () => config.loadingStrategy === 'eager' ? 'eager' as const : 'lazy' as const,
    shouldPreload: (index: number) => config.loadingStrategy === 'eager' && index < 2,
  };
}
