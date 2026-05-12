/**
 * Gallery Modal - Mobile-Specific Gesture Hook
 *
 * Touch gestures for mobile gallery experience:
 * - Swipe down to close modal
 * - Tap-to-toggle UI controls visibility
 * - Pinch-to-zoom support (optional)
 *
 * System 10: Performance (passive listeners, transform-based animations)
 * System 11: UX Polish & Microinteraction Engine (gesture feel, timing)
 * System 17: Accessibility (preserve all existing a11y features)
 *
 * ⚠️ MOBILE ONLY - Desktop interactions preserved.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { useDeviceCapabilities } from './useDeviceCapabilities';

export interface MobileGestureOptions {
    /** Callback when swipe-down-to-close gesture completes */
    onClose: () => void;

    /** Enable swipe down to close (default: true) */
    enableSwipeToClose?: boolean;

    /** Enable tap-to-toggle controls (default: true) */
    enableTapToToggle?: boolean;

    /** Enable pinch-to-zoom (default: false - future enhancement) */
    enablePinchZoom?: boolean;

    /** Swipe down threshold in pixels (default: 100) */
    swipeDownThreshold?: number;

    /** Tap debounce delay in ms (default: 300) */
    tapDebounceMs?: number;
}

export interface MobileGestureState {
    /** UI controls are visible */
    controlsVisible: boolean;

    /** Current zoom scale (1.0 = no zoom) */
    zoomScale: number;

    /** Vertical swipe progress (0 = no swipe, 1 = threshold reached) */
    swipeProgress: number;

    /** Toggle controls visibility */
    toggleControls: () => void;

    /** Reset zoom to default */
    resetZoom: () => void;

    /** Handlers for gesture container */
    gestureHandlers: {
        onTouchStart: (e: React.TouchEvent) => void;
        onTouchMove: (e: React.TouchEvent) => void;
        onTouchEnd: (e: React.TouchEvent) => void;
    };
}

/**
 * Mobile-only gesture handling for gallery modal.
 *
 * Features:
 * - Swipe down to close (vertical dismissal)
 * - Tap to toggle UI controls
 * - Pinch to zoom (optional)
 *
 * Does NOT interfere with:
 * - Desktop mouse interactions
 * - Desktop keyboard navigation
 * - Horizontal swipe navigation (handled by useGalleryState)
 *
 * @param options - Gesture configuration
 * @returns Gesture state and handlers
 *
 * @example
 * ```tsx
 * const { controlsVisible, gestureHandlers } = useMobileGestures({
 *   onClose: handleClose,
 *   enableSwipeToClose: true,
 * });
 *
 * <div {...gestureHandlers}>
 *   {controlsVisible && <Controls />}
 * </div>
 * ```
 */
export const useMobileGestures = ({
    onClose,
    enableSwipeToClose = true,
    enableTapToToggle = true,
    enablePinchZoom = false,
    swipeDownThreshold = 100,
    tapDebounceMs = 300,
}: MobileGestureOptions): MobileGestureState => {
    const { isMobile } = useDeviceCapabilities();

    const [controlsVisible, setControlsVisible] = useState(true);
    const [zoomScale, setZoomScale] = useState(1.0);
    const [swipeProgress, setSwipeProgress] = useState(0);

    // Touch state tracking
    const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
    const lastTapRef = useRef<number>(0);
    const initialPinchDistanceRef = useRef<number | null>(null);

    // Toggle controls visibility
    const toggleControls = useCallback(() => {
        setControlsVisible((prev) => !prev);
    }, []);

    // Reset zoom to default
    const resetZoom = useCallback(() => {
        setZoomScale(1.0);
    }, []);

    // Calculate distance between two touch points (for pinch detection)
    const getTouchDistance = useCallback((touches: React.TouchList): number => {
        if (touches.length < 2) return 0;
        const dx = touches[0].clientX - touches[1].clientX;
        const dy = touches[0].clientY - touches[1].clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }, []);

    // Touch start handler
    const handleTouchStart = useCallback(
        (e: React.TouchEvent) => {
            if (!isMobile) return;

            const touch = e.touches[0];
            touchStartRef.current = {
                x: touch.clientX,
                y: touch.clientY,
                time: Date.now(),
            };

            // Pinch zoom: track initial distance
            if (enablePinchZoom && e.touches.length === 2) {
                initialPinchDistanceRef.current = getTouchDistance(e.touches);
            }
        },
        [isMobile, enablePinchZoom, getTouchDistance]
    );

    // Touch move handler
    const handleTouchMove = useCallback(
        (e: React.TouchEvent) => {
            if (!isMobile || !touchStartRef.current) return;

            // Pinch zoom handling
            if (enablePinchZoom && e.touches.length === 2) {
                const currentDistance = getTouchDistance(e.touches);
                const initialDistance = initialPinchDistanceRef.current;

                if (initialDistance && initialDistance > 0) {
                    const newScale = Math.max(
                        1.0,
                        Math.min(3.0, (currentDistance / initialDistance) * zoomScale)
                    );
                    setZoomScale(newScale);
                }
                return;
            }

            // Swipe down to close handling (single touch only)
            if (enableSwipeToClose && e.touches.length === 1) {
                const touch = e.touches[0];
                const deltaY = touch.clientY - touchStartRef.current.y;
                const deltaX = Math.abs(touch.clientX - touchStartRef.current.x);

                // Only treat as vertical swipe if mostly vertical movement (more than 2x vertical than horizontal)
                // This ensures horizontal swipes (for image navigation) are NOT blocked
                if (deltaY > 20 && deltaY > deltaX * 2) {
                    const progress = Math.min(1, deltaY / swipeDownThreshold);
                    setSwipeProgress(progress);

                    // Only prevent default for clear vertical swipes (close gesture)
                    // Horizontal swipes pass through to framer-motion drag
                    if (progress > 0.1) {
                        e.preventDefault();
                    }
                }
                // Note: If horizontal movement dominates, we do NOT call preventDefault()
                // allowing the touch event to propagate to framer-motion's drag handlers
            }
        },
        [
            isMobile,
            enableSwipeToClose,
            enablePinchZoom,
            swipeDownThreshold,
            zoomScale,
            getTouchDistance,
        ]
    );

    // Touch end handler
    const handleTouchEnd = useCallback(
        (e: React.TouchEvent) => {
            if (!isMobile || !touchStartRef.current) return;

            const touchEnd = e.changedTouches[0];
            const deltaY = touchEnd.clientY - touchStartRef.current.y;
            const deltaX = touchEnd.clientX - touchStartRef.current.x;
            const duration = Date.now() - touchStartRef.current.time;

            // Swipe down to close
            if (enableSwipeToClose && deltaY > swipeDownThreshold) {
                onClose();
                setSwipeProgress(0);
                touchStartRef.current = null;
                return;
            }

            // Reset swipe progress
            setSwipeProgress(0);

            // Tap to toggle controls (short duration, minimal movement)
            if (
                enableTapToToggle &&
                duration < tapDebounceMs &&
                Math.abs(deltaX) < 10 &&
                Math.abs(deltaY) < 10
            ) {
                const now = Date.now();
                const timeSinceLastTap = now - lastTapRef.current;

                // Ignore rapid double-taps (likely zoom or navigation intent)
                if (timeSinceLastTap > 250) {
                    toggleControls();
                    lastTapRef.current = now;
                }
            }

            // Reset pinch tracking
            initialPinchDistanceRef.current = null;
            touchStartRef.current = null;
        },
        [
            isMobile,
            enableSwipeToClose,
            enableTapToToggle,
            swipeDownThreshold,
            tapDebounceMs,
            onClose,
            toggleControls,
        ]
    );

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            touchStartRef.current = null;
            initialPinchDistanceRef.current = null;
        };
    }, []);

    return {
        controlsVisible,
        zoomScale,
        swipeProgress,
        toggleControls,
        resetZoom,
        gestureHandlers: {
            onTouchStart: handleTouchStart,
            onTouchMove: handleTouchMove,
            onTouchEnd: handleTouchEnd,
        },
    };
};
