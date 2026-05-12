/**
 * Gallery Modal - Core Navigation State Hook
 *
 * Device-agnostic gallery navigation logic extracted from useGalleryNavigation.
 * Handles image index state, direction tracking, and swipe detection.
 * Safe to use in both desktop and mobile presentation layers.
 */

import { useState, useCallback, useEffect } from 'react';
import { PanInfo } from 'framer-motion';
import { UseGalleryStateOptions, UseGalleryStateReturn } from './types';

/**
 * Core gallery navigation state management hook.
 *
 * Provides image index state, navigation functions, and swipe handling
 * without any device-specific UI concerns.
 *
 * @param options - Configuration options
 * @returns Navigation state and action functions
 *
 * @example
 * ```tsx
 * const { currentIndex, showNext, showPrev } = useGalleryState({
 *   totalImages: images.length,
 *   initialIndex: 0,
 *   isOpen: true,
 * });
 * ```
 */
export const useGalleryState = ({
    totalImages,
    initialIndex = 0,
    isOpen = true,
    swipeThreshold = 50,
    enableKeyboardNav = true,
    onClose,
}: UseGalleryStateOptions): UseGalleryStateReturn => {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [direction, setDirection] = useState(0);

    // Reset to initial index when modal opens
    useEffect(() => {
        if (isOpen) {
            setCurrentIndex(initialIndex);
        }
    }, [isOpen, initialIndex]);

    // Navigate to next image (circular)
    const showNext = useCallback(() => {
        setDirection(1);
        setCurrentIndex((prev) => (prev + 1) % totalImages);
    }, [totalImages]);

    // Navigate to previous image (circular)
    const showPrev = useCallback(() => {
        setDirection(-1);
        setCurrentIndex((prev) => (prev - 1 + totalImages) % totalImages);
    }, [totalImages]);

    // Navigate to a specific index using shortest arc on the circle (System 10: one transition, not N steps)
    const goToIndex = useCallback(
        (index: number) => {
            if (totalImages <= 0 || index < 0 || index >= totalImages || index === currentIndex) return;
            const forward = (index - currentIndex + totalImages) % totalImages;
            const backward = (currentIndex - index + totalImages) % totalImages;
            setDirection(forward <= backward ? 1 : -1);
            setCurrentIndex(index);
        },
        [currentIndex, totalImages]
    );

    // Handle drag/swipe end event (works for mouse and touch)
    const handleDragEnd = useCallback(
        (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
            if (info.offset.x > swipeThreshold) {
                showPrev();
            } else if (info.offset.x < -swipeThreshold) {
                showNext();
            }
        },
        [showNext, showPrev, swipeThreshold]
    );

    // Keyboard navigation (Arrow Left/Right + Escape to close)
    useEffect(() => {
        if (!enableKeyboardNav || !isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') showPrev();
            else if (e.key === 'ArrowRight') showNext();
            // Escape is handled exclusively by usePortalMount to avoid double-close.
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, showNext, showPrev, enableKeyboardNav]);

    return {
        currentIndex,
        direction,
        showNext,
        showPrev,
        goToIndex,
        handleDragEnd,
    };
};
