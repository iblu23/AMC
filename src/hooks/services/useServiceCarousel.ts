import { useState, useRef, useCallback, useEffect } from 'react';
import { usePerformanceMode } from '../useReducedMotion';

interface UseServiceCarouselProps {
    totalItems: number;
    autoRotate?: boolean;
    autoRotateInterval?: number;
}

interface UseServiceCarouselReturn {
    currentIndex: number;
    isDragging: boolean;
    rotationOffset: number;
    rotate: (direction: number) => void;
    handleDragStart: (clientX: number, clientY: number) => void;
    handleDragMove: (clientX: number, clientY: number) => void;
    handleDragEnd: () => void;
    handleKeyDown: (e: KeyboardEvent) => void;
    handleWheel: (e: WheelEvent) => void;
    setCurrentIndex: (index: number) => void;
}

export const useServiceCarousel = ({
    totalItems,
    autoRotate = false,
    autoRotateInterval = 4000,
}: UseServiceCarouselProps): UseServiceCarouselReturn => {
    const { isMobile, prefersReducedMotion } = usePerformanceMode();
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isDragging, setIsDragging] = useState(false);

    // Refs for drag and momentum
    const dragStartX = useRef(0);
    const dragStartY = useRef(0);
    const lastDragX = useRef(0);
    const dragVelocity = useRef(0);
    const lastDragTime = useRef(0);
    const animationFrameId = useRef<number | null>(null);
    const rotationOffset = useRef(0);

    // Rotation functions
    const rotate = useCallback(
        (direction: number) => {
            setCurrentIndex((prev) => {
                const next = prev + direction;
                if (next < 0) return totalItems - 1;
                if (next >= totalItems) return 0;
                return next;
            });
        },
        [totalItems]
    );

    // Smooth rotation with fractional positioning
    const smoothRotate = useCallback(
        (delta: number) => {
            rotationOffset.current += delta;

            // Normalize rotation offset
            while (rotationOffset.current >= 1) {
                rotationOffset.current -= 1;
                setCurrentIndex((prev) => (prev + 1) % totalItems);
            }
            while (rotationOffset.current <= -1) {
                rotationOffset.current += 1;
                setCurrentIndex((prev) => (prev - 1 + totalItems) % totalItems);
            }
        },
        [totalItems]
    );

    // Apply momentum physics
    const applyMomentum = useCallback(() => {
        if (Math.abs(dragVelocity.current) < 0.001) {
            dragVelocity.current = 0;
            animationFrameId.current = null;
            return;
        }

        // Apply friction - stronger on mobile for better control
        const friction = isMobile ? 0.85 : 0.92;
        dragVelocity.current *= friction;

        // Apply velocity to rotation
        smoothRotate(dragVelocity.current);

        // Continue animation
        animationFrameId.current = requestAnimationFrame(applyMomentum);
    }, [smoothRotate, isMobile]);

    // Event handlers
    const handleDragStart = useCallback((clientX: number, clientY: number) => {
        setIsDragging(true);
        dragStartX.current = clientX;
        dragStartY.current = clientY;
        lastDragX.current = clientX;
        lastDragTime.current = Date.now();
        dragVelocity.current = 0;

        // Cancel any ongoing momentum animation
        if (animationFrameId.current) {
            cancelAnimationFrame(animationFrameId.current);
            animationFrameId.current = null;
        }
    }, []);

    const handleDragMove = useCallback(
        (clientX: number, clientY: number) => {
            if (!isDragging) return;

            const deltaX = clientX - lastDragX.current;
            const deltaY = clientY - dragStartY.current;
            const now = Date.now();
            const deltaTime = Math.max(1, now - lastDragTime.current);

            // Check if drag is primarily horizontal
            if (Math.abs(clientX - dragStartX.current) > Math.abs(deltaY)) {
                // Calculate velocity for momentum
                dragVelocity.current = deltaX / deltaTime;

                // Apply rotation based on drag distance
                const rotationDelta = deltaX * 0.003;

                if (prefersReducedMotion) {
                    // Snap rotation for reduced motion
                    if (Math.abs(deltaX) > 50) {
                        rotate(deltaX > 0 ? -1 : 1);
                        dragStartX.current = clientX;
                    }
                } else {
                    smoothRotate(rotationDelta);
                }
            }

            lastDragX.current = clientX;
            lastDragTime.current = now;
        },
        [isDragging, rotate, smoothRotate, prefersReducedMotion]
    );

    const handleDragEnd = useCallback(() => {
        if (!isDragging) return;
        setIsDragging(false);

        // Apply momentum if velocity is significant
        if (Math.abs(dragVelocity.current) > 0.5 && !prefersReducedMotion) {
            animationFrameId.current = requestAnimationFrame(applyMomentum);
        } else {
            // Snap to nearest item
            if (Math.abs(rotationOffset.current) > 0.3) {
                rotate(rotationOffset.current > 0 ? 1 : -1);
            }
            rotationOffset.current = 0;
        }
    }, [isDragging, applyMomentum, rotate, prefersReducedMotion]);

    const handleKeyDown = useCallback(
        (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                rotate(-1);
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                rotate(1);
            }
        },
        [rotate]
    );

    const handleWheel = useCallback(
        (e: WheelEvent) => {
            if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
                e.preventDefault();
                if (prefersReducedMotion) {
                    if (e.deltaX > 30) rotate(1);
                    else if (e.deltaX < -30) rotate(-1);
                } else {
                    const delta = -e.deltaX * 0.002;
                    smoothRotate(delta);
                }
            }
        },
        [rotate, smoothRotate, prefersReducedMotion]
    );

    // Auto-rotation effect
    useEffect(() => {
        if (!autoRotate || isDragging || prefersReducedMotion) return;

        const interval = setInterval(() => {
            rotate(1);
        }, autoRotateInterval);

        return () => clearInterval(interval);
    }, [autoRotate, autoRotateInterval, isDragging, rotate, prefersReducedMotion]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (animationFrameId.current) {
                cancelAnimationFrame(animationFrameId.current);
            }
        };
    }, []);

    return {
        currentIndex,
        isDragging,
        rotationOffset: rotationOffset.current,
        rotate,
        handleDragStart,
        handleDragMove,
        handleDragEnd,
        handleKeyDown,
        handleWheel,
        setCurrentIndex,
    };
};
