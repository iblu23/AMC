/**
 * Hardware Acceleration Utilities
 *
 * Provides utilities for GPU-accelerated transforms and animations
 * optimized for both desktop and mobile devices.
 */

import { CSSProperties } from 'react';

/**
 * GPU-accelerated transform base
 * Forces GPU layer creation for smooth animations
 */
export const gpuLayer: CSSProperties = {
    transform: 'translateZ(0)',
    willChange: 'transform',
    backfaceVisibility: 'hidden',
    WebkitBackfaceVisibility: 'hidden',
};

/**
 * GPU-accelerated transform with perspective
 * For 3D transforms and tilt effects
 */
export const gpu3D: CSSProperties = {
    ...gpuLayer,
    transformStyle: 'preserve-3d',
    WebkitTransformStyle: 'preserve-3d',
};

/**
 * Optimized for smooth opacity transitions
 */
export const gpuOpacity: CSSProperties = {
    willChange: 'opacity',
    backfaceVisibility: 'hidden',
};

/**
 * Optimized for smooth scale animations
 */
export const gpuScale: CSSProperties = {
    ...gpuLayer,
    willChange: 'transform, opacity',
};

/**
 * Optimized for glassmorphism/backdrop effects
 */
export const gpuBackdrop: CSSProperties = {
    ...gpuLayer,
    willChange: 'backdrop-filter',
};

/**
 * Composite layer for complex animations
 * Use sparingly - creates separate compositor layer
 */
export const compositeLayer: CSSProperties = {
    ...gpuLayer,
    isolation: 'isolate',
};

/**
 * Apply hardware acceleration to an element
 * Returns cleanup function to remove will-change
 */
export function enableHardwareAcceleration(
    element: HTMLElement,
    properties: string[] = ['transform']
): () => void {
    if (!element || !element.style) return () => {};

    element.style.transform = 'translateZ(0)';
    element.style.willChange = properties.join(', ');
    element.style.backfaceVisibility = 'hidden';

    return () => {
        element.style.willChange = 'auto';
    };
}

/**
 * Mobile-optimized GPU acceleration
 * Reduces will-change usage to prevent memory issues
 */
export const mobileGpuLayer: CSSProperties = {
    transform: 'translateZ(0)',
    backfaceVisibility: 'hidden',
    // Don't use will-change on mobile by default
};

/**
 * Get appropriate GPU acceleration based on device
 */
export function getGpuStyle(isMobile: boolean = false): CSSProperties {
    return isMobile ? mobileGpuLayer : gpuLayer;
}

/**
 * Optimize element for scrolling performance
 */
export const scrollOptimized: CSSProperties = {
    willChange: 'scroll-position',
    WebkitOverflowScrolling: 'touch',
};

/**
 * Anti-aliasing optimization for text
 */
export const textOptimized: CSSProperties = {
    WebkitFontSmoothing: 'antialiased',
    MozOsxFontSmoothing: 'grayscale',
    textRendering: 'optimizeLegibility',
};

/**
 * Combine multiple optimization styles
 */
export function combineOptimizations(...styles: CSSProperties[]): CSSProperties {
    return Object.assign({}, ...styles);
}

/**
 * Performance-aware animation class generator
 */
export function getAnimationClass(
    baseClass: string,
    isMobile: boolean,
    prefersReducedMotion: boolean
): string {
    if (prefersReducedMotion) return `${baseClass}-static`;
    if (isMobile) return `${baseClass}-mobile`;
    return baseClass;
}

/**
 * CSS containment for performance isolation
 */
export const containLayout: CSSProperties = {
    contain: 'layout',
};

export const containPaint: CSSProperties = {
    contain: 'paint',
};

export const containStrict: CSSProperties = {
    contain: 'strict',
};

export const containContent: CSSProperties = {
    contain: 'content',
};

/**
 * Optimize for animations that change frequently
 */
export const highFrequencyAnimation: CSSProperties = {
    ...gpuLayer,
    willChange: 'transform, opacity',
    contain: 'layout style paint',
};

/**
 * Optimize for hover effects
 */
export const hoverOptimized: CSSProperties = {
    transform: 'translateZ(0)',
    transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
};

/**
 * Create optimized keyframe animation style
 */
export function createOptimizedAnimation(
    duration: number = 1,
    easing: string = 'cubic-bezier(0.4, 0, 0.2, 1)',
    properties: string[] = ['transform', 'opacity']
): CSSProperties {
    return {
        ...gpuLayer,
        willChange: properties.join(', '),
        transition: properties.map((prop) => `${prop} ${duration}s ${easing}`).join(', '),
    };
}

export default {
    gpuLayer,
    gpu3D,
    gpuOpacity,
    gpuScale,
    gpuBackdrop,
    compositeLayer,
    mobileGpuLayer,
    scrollOptimized,
    textOptimized,
    containLayout,
    containPaint,
    containStrict,
    containContent,
    highFrequencyAnimation,
    hoverOptimized,
    enableHardwareAcceleration,
    getGpuStyle,
    combineOptimizations,
    getAnimationClass,
    createOptimizedAnimation,
};
