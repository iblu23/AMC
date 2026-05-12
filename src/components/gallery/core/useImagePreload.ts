/**
 * Gallery Modal - Image Preloading Hook
 *
 * Optimizes gallery performance by preloading adjacent images based on device capabilities.
 * Desktop: Preload ±2 adjacent images (more bandwidth available)
 * Mobile: Preload ±1 adjacent images (conserve bandwidth)
 *
 * System 10: Core Web Vitals & Performance
 * - Reduces navigation latency
 * - Prevents network waterfall
 * - Preserves desktop image quality (100%)
 * - Adapts to mobile bandwidth constraints
 */

import { useEffect } from 'react';
import { useDeviceCapabilities } from './useDeviceCapabilities';

export interface ImagePreloadOptions {
    /** Array of image URLs */
    images: string[];

    /** Current visible image index */
    currentIndex: number;

    /** Whether modal is open (only preload when visible) */
    isOpen: boolean;

    /** Desktop preload range (default: 2 = ±2 images) */
    desktopRange?: number;

    /** Mobile preload range (default: 1 = ±1 images) */
    mobileRange?: number;
}

/**
 * Preload adjacent images for smoother navigation.
 *
 * Uses browser's native Image() constructor for async preloading.
 * Does NOT render hidden images (avoids DOM overhead).
 * Desktop gets more preload range (better network conditions).
 * Mobile gets conservative range (bandwidth/battery savings).
 *
 * @param options - Preload configuration
 *
 * @example
 * ```tsx
 * useImagePreload({
 *   images: imageUrls,
 *   currentIndex: 2,
 *   isOpen: true,
 * });
 * // Desktop: Preloads images 0, 1, 3, 4 (±2)
 * // Mobile: Preloads images 1, 3 (±1)
 * ```
 */
export const useImagePreload = ({
    images,
    currentIndex,
    isOpen,
    desktopRange = 2,
    mobileRange = 1,
}: ImagePreloadOptions): void => {
    const { isMobile } = useDeviceCapabilities();

    useEffect(() => {
        // Only preload when modal is open
        if (!isOpen || images.length === 0) return;

        // Determine preload range based on device
        const range = isMobile ? mobileRange : desktopRange;

        // Calculate adjacent indices to preload (circular)
        const indicesToPreload: number[] = [];
        for (let offset = 1; offset <= range; offset++) {
            // Previous images
            const prevIndex = (currentIndex - offset + images.length) % images.length;
            indicesToPreload.push(prevIndex);

            // Next images
            const nextIndex = (currentIndex + offset) % images.length;
            indicesToPreload.push(nextIndex);
        }

        // Preload images using native Image() constructor
        const preloadPromises = indicesToPreload.map((index) => {
            const imageUrl = images[index];
            if (!imageUrl) return Promise.resolve();

            return new Promise<void>((resolve, reject) => {
                const img = new Image();

                img.onload = () => resolve();
                img.onerror = () => reject(new Error(`Failed to preload image: ${imageUrl}`));

                // Start preload
                img.src = imageUrl;
            }).catch((error) => {
                // Silently handle preload failures (graceful degradation)
                if (process.env.NODE_ENV === 'development') {
                    console.warn('Image preload failed:', error);
                }
            });
        });

        // Track preload status (for debugging in dev mode)
        if (process.env.NODE_ENV === 'development') {
            Promise.all(preloadPromises).then(() => {
                console.debug(
                    `[Gallery] Preloaded ${indicesToPreload.length} adjacent images (${isMobile ? 'mobile' : 'desktop'} mode)`
                );
            });
        }

        // Cleanup: Cancel pending preloads on unmount (via AbortController would be ideal, but Image() doesn't support it)
        // Instead, we rely on browser's native resource management
    }, [images, currentIndex, isOpen, isMobile, mobileRange, desktopRange]);
};
