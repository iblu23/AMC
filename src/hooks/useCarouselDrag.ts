import { useState, useRef, useCallback } from 'react';

interface UseCarouselDragOptions {
    totalItems: number;
    onRotate?: (newIndex: number) => void;
    isMobile?: boolean;
}

export const useCarouselDrag = ({
    totalItems,
    onRotate,
    isMobile = false,
}: UseCarouselDragOptions) => {
    const [isDragging, setIsDragging] = useState(false);
    const dragStartX = useRef(0);
    const dragStartY = useRef(0);
    const lastDragX = useRef(0);
    const dragVelocity = useRef(0);
    const lastDragTime = useRef(0);
    const animationFrameId = useRef<number | null>(null);
    const rotationOffset = useRef(0);

    const smoothRotate = useCallback(
        (delta: number, setCurrentIndex: (value: number | ((prev: number) => number)) => void) => {
            rotationOffset.current += delta;

            while (rotationOffset.current >= 1) {
                rotationOffset.current -= 1;
                setCurrentIndex((prev) => {
                    const next = (prev + 1) % totalItems;
                    onRotate?.(next);
                    return next;
                });
            }
            while (rotationOffset.current <= -1) {
                rotationOffset.current += 1;
                setCurrentIndex((prev) => {
                    const next = (prev - 1 + totalItems) % totalItems;
                    onRotate?.(next);
                    return next;
                });
            }
        },
        [totalItems, onRotate]
    );

    const applyMomentum = useCallback(() => {
        const friction = isMobile ? 0.92 : 0.95;
        const minVelocity = 0.001;

        if (Math.abs(dragVelocity.current) > minVelocity) {
            dragVelocity.current *= friction;
            animationFrameId.current = requestAnimationFrame(() => applyMomentum());
        } else {
            dragVelocity.current = 0;
            if (animationFrameId.current !== null) {
                cancelAnimationFrame(animationFrameId.current);
                animationFrameId.current = null;
            }
        }
    }, [isMobile]);

    const handleDragStart = useCallback((clientX: number, clientY: number) => {
        setIsDragging(true);
        dragStartX.current = clientX;
        dragStartY.current = clientY;
        lastDragX.current = clientX;
        lastDragTime.current = Date.now();
        dragVelocity.current = 0;

        if (animationFrameId.current !== null) {
            cancelAnimationFrame(animationFrameId.current);
            animationFrameId.current = null;
        }
    }, []);

    const handleDragMove = useCallback(
        (
            clientX: number,
            setCurrentIndex: (value: number | ((prev: number) => number)) => void
        ) => {
            if (!isDragging) return;

            const deltaX = clientX - lastDragX.current;
            const now = Date.now();
            const deltaTime = now - lastDragTime.current;

            if (deltaTime > 0) {
                dragVelocity.current = deltaX / deltaTime;
            }

            const sensitivity = isMobile ? 0.003 : 0.002;
            smoothRotate(deltaX * sensitivity, setCurrentIndex);

            lastDragX.current = clientX;
            lastDragTime.current = now;
        },
        [isDragging, isMobile, smoothRotate]
    );

    const handleDragEnd = useCallback(() => {
        setIsDragging(false);
        if (Math.abs(dragVelocity.current) > 0.001) {
            applyMomentum();
        }
    }, [applyMomentum]);

    const cleanup = useCallback(() => {
        if (animationFrameId.current !== null) {
            cancelAnimationFrame(animationFrameId.current);
            animationFrameId.current = null;
        }
    }, []);

    return {
        isDragging,
        dragStartX,
        dragStartY,
        rotationOffset,
        handleDragStart,
        handleDragMove,
        handleDragEnd,
        cleanup,
    };
};
