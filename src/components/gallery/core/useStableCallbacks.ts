/**
 * Gallery Modal - Stable Callbacks Hook
 *
 * Provides ultra-stable callbacks for gallery interactions.
 * Uses refs to eliminate dependency array churn.
 *
 * System 10: Performance - Stable callbacks prevent child re-renders
 * System 11: UX - Consistent interaction behavior
 */

import { useRef, useCallback, useMemo } from 'react';

interface UseStableGalleryCallbacksOptions {
    totalImages: number;
    onIndexChange?: (index: number) => void;
}

interface UseStableGalleryCallbacksReturn {
    stableGoToIndex: (index: number) => void;
    stableNext: () => void;
    stablePrev: () => void;
    currentIndexRef: React.MutableRefObject<number>;
}

/**
 * Provides stable callbacks that don't change between renders.
 * Uses refs to track current index, eliminating dependency array issues.
 */
export const useStableGalleryCallbacks = ({
    totalImages,
    onIndexChange,
}: UseStableGalleryCallbacksOptions): UseStableGalleryCallbacksReturn => {
    const currentIndexRef = useRef(0);
    const totalImagesRef = useRef(totalImages);
    const onIndexChangeRef = useRef(onIndexChange);

    // Keep refs in sync
    totalImagesRef.current = totalImages;
    onIndexChangeRef.current = onIndexChange;

    const stableGoToIndex = useCallback((index: number) => {
        if (
            totalImagesRef.current <= 0 ||
            index < 0 ||
            index >= totalImagesRef.current ||
            index === currentIndexRef.current
        ) {
            return;
        }
        currentIndexRef.current = index;
        onIndexChangeRef.current?.(index);
    }, []);

    const stableNext = useCallback(() => {
        const nextIndex = (currentIndexRef.current + 1) % totalImagesRef.current;
        currentIndexRef.current = nextIndex;
        onIndexChangeRef.current?.(nextIndex);
    }, []);

    const stablePrev = useCallback(() => {
        const prevIndex = (currentIndexRef.current - 1 + totalImagesRef.current) % totalImagesRef.current;
        currentIndexRef.current = prevIndex;
        onIndexChangeRef.current?.(prevIndex);
    }, []);

    return {
        stableGoToIndex,
        stableNext,
        stablePrev,
        currentIndexRef,
    };
};

/**
 * Creates a stable image click handler that won't cause re-renders
 */
export const useStableImageClickHandler = (
    onImageClick: (index: number) => void
): ((index: number) => void) => {
    const onImageClickRef = useRef(onImageClick);
    onImageClickRef.current = onImageClick;

    return useCallback((index: number) => {
        onImageClickRef.current(index);
    }, []);
};

/**
 * Memoized image data transformation
 * Prevents array recreation on every render
 */
export const useMemoizedImages = (
    images: string[] | { url: string; alt?: string }[]
): string[] => {
    return useMemo(() => {
        if (Array.isArray(images) && images.length > 0 && typeof images[0] === 'string') {
            return images as string[];
        }
        return (images as { url: string }[]).map((img) => img.url);
    }, [images]);
};
