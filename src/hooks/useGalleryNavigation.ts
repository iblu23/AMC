import { useState, useCallback, useEffect } from 'react';
import { PanInfo } from 'framer-motion';

interface UseGalleryNavigationOptions {
    totalImages: number;
    initialIndex?: number;
    isOpen?: boolean;
    swipeThreshold?: number;
    enableKeyboardNav?: boolean;
}

export const useGalleryNavigation = ({
    totalImages,
    initialIndex = 0,
    isOpen = true,
    swipeThreshold = 50,
    enableKeyboardNav = true,
}: UseGalleryNavigationOptions) => {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [direction, setDirection] = useState(0);

    useEffect(() => {
        if (isOpen) {
            setCurrentIndex(initialIndex);
        }
    }, [isOpen, initialIndex]);

    const showNext = useCallback(() => {
        setDirection(1);
        setCurrentIndex((prev) => (prev + 1) % totalImages);
    }, [totalImages]);

    const showPrev = useCallback(() => {
        setDirection(-1);
        setCurrentIndex((prev) => (prev - 1 + totalImages) % totalImages);
    }, [totalImages]);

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

    useEffect(() => {
        if (!enableKeyboardNav || !isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') showPrev();
            if (e.key === 'ArrowRight') showNext();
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
