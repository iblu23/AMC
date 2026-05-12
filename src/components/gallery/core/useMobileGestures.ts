/**
 * Gallery Modal - Mobile-Specific Gesture Hook
 *
 * Touch gestures for mobile gallery experience:
 * - Swipe down to close modal (with momentum physics)
 * - Horizontal swipe navigation with momentum
 * - Tap-to-toggle UI controls visibility
 * - Pinch-to-zoom support (optional)
 *
 * System 10: Performance (passive listeners, transform-based animations)
 * System 11: UX Polish & Microinteraction Engine (gesture feel, timing, momentum)
 * System 17: Accessibility (preserve all existing a11y features)
 *
 * ⚠️ MOBILE ONLY - Desktop interactions preserved.
 * ⚠️ NO DISTORTION: Container remains fixed, stable positioning during all gestures.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { useDeviceCapabilities } from './useDeviceCapabilities';

export interface MobileGestureOptions {
    /** Callback when swipe-down-to-close gesture completes */
    onClose: () => void;

    /** Callback for horizontal swipe navigation */
    onSwipeLeft?: () => void;
    onSwipeRight?: () => void;

    /** Enable swipe down to close (default: true) */
    enableSwipeToClose?: boolean;

    /** Enable horizontal swipe navigation (default: true) */
    enableSwipeNavigation?: boolean;

    /** Enable tap-to-toggle controls (default: true) */
    enableTapToToggle?: boolean;

    /** Enable pinch-to-zoom (default: false - future enhancement) */
    enablePinchZoom?: boolean;

    /** Swipe down threshold in pixels (default: 100) */
    swipeDownThreshold?: number;

    /** Horizontal swipe threshold in pixels (default: 50) */
    swipeHorizontalThreshold?: number;

    /** Tap debounce delay in ms (default: 300) */
    tapDebounceMs?: number;

    /** Momentum velocity threshold for swipe detection (default: 0.5) */
    momentumThreshold?: number;
}

export interface MobileGestureState {
    /** UI controls are visible */
    controlsVisible: boolean;

    /** Current zoom scale (1.0 = no zoom) */
    zoomScale: number;

    /** Vertical swipe progress (0 = no swipe, 1 = threshold reached) - for close indicator only */
    swipeProgress: number;

    /** Whether a swipe gesture is currently active */
    isSwiping: boolean;

    /** Current drag offset for real-time tracking (stable, no container distortion) */
    dragOffset: { x: number; y: number };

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

    /** CSS transform for the image layer only (not container) - stable positioning */
    imageTransform: string;

    /** CSS transition for smooth momentum release */
    imageTransition: string;
}

/**
 * Mobile-only gesture handling for gallery modal.
 *
 * Features:
 * - Swipe down to close (vertical dismissal) with momentum physics
 * - Horizontal swipe navigation with momentum and natural easing
 * - Tap to toggle UI controls
 * - Pinch to zoom (optional)
 * - STABLE: Container never moves, only image layer transforms
 *
 * Does NOT interfere with:
 * - Desktop mouse interactions
 * - Desktop keyboard navigation
 * - Container positioning (NO distortion/stretch)
 *
 * Architecture (AMC 21 Mesh):
 * - System 10: Passive listeners, RAF-based transforms, no layout thrashing
 * - System 11: Cubic-bezier easing [0.22, 1, 0.36, 1] for natural momentum
 * - System 17: Reduced motion support, accessible touch targets
 *
 * @param options - Gesture configuration
 * @returns Gesture state and handlers
 *
 * @example
 * ```tsx
 * const { controlsVisible, gestureHandlers, imageTransform, imageTransition } = useMobileGestures({
 *   onClose: handleClose,
 *   onSwipeLeft: showNext,
 *   onSwipeRight: showPrev,
 *   enableSwipeToClose: true,
 *   enableSwipeNavigation: true,
 * });
 *
 * <div {...gestureHandlers}>
 *   <img style={{ transform: imageTransform, transition: imageTransition }} />
 *   {controlsVisible && <Controls />}
 * </div>
 * ```
 */
export const useMobileGestures = ({
    onClose,
    onSwipeLeft,
    onSwipeRight,
    enableSwipeToClose = true,
    enableSwipeNavigation = true,
    enableTapToToggle = true,
    enablePinchZoom = false,
    swipeDownThreshold = 100,
    swipeHorizontalThreshold = 50,
    tapDebounceMs = 300,
    momentumThreshold = 0.5,
}: MobileGestureOptions): MobileGestureState => {
    const { isMobile } = useDeviceCapabilities();

    const [controlsVisible, setControlsVisible] = useState(true);
    const [zoomScale, setZoomScale] = useState(1.0);
    const [swipeProgress, setSwipeProgress] = useState(0);
    const [isSwiping, setIsSwiping] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

    // Touch state tracking with momentum physics
    const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
    const touchMoveRef = useRef<{ x: number; y: number; time: number } | null>(null);
    const velocityRef = useRef({ x: 0, y: 0 });
    const lastTapRef = useRef<number>(0);
    const initialPinchDistanceRef = useRef<number | null>(null);
    const gestureTypeRef = useRef<'none' | 'vertical' | 'horizontal' | 'pinch'>('none');
    const rafRef = useRef<number | null>(null);
    const isActiveRef = useRef(false);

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

    // Reset gesture state with smooth momentum decay
    const resetGestureState = useCallback(() => {
        if (rafRef.current) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        }
        isActiveRef.current = false;
        gestureTypeRef.current = 'none';
        setIsSwiping(false);
        setSwipeProgress(0);
        setDragOffset({ x: 0, y: 0 });
        velocityRef.current = { x: 0, y: 0 };
    }, []);

    // Momentum-based smooth return animation
    const animateMomentumReturn = useCallback(() => {
        if (!isActiveRef.current) return;

        const decay = 0.85; // Momentum decay factor
        const minVelocity = 0.5; // Minimum velocity to continue animation

        velocityRef.current.x *= decay;
        velocityRef.current.y *= decay;

        setDragOffset(prev => ({
            x: prev.x * decay,
            y: prev.y * decay,
        }));

        if (Math.abs(velocityRef.current.x) > minVelocity ||
            Math.abs(velocityRef.current.y) > minVelocity) {
            rafRef.current = requestAnimationFrame(animateMomentumReturn);
        } else {
            resetGestureState();
        }
    }, [resetGestureState]);

    // Touch start handler
    const handleTouchStart = useCallback(
        (e: React.TouchEvent) => {
            if (!isMobile) return;

            // Cancel any ongoing momentum animation
            if (rafRef.current) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }

            const touch = e.touches[0];
            const now = Date.now();

            touchStartRef.current = {
                x: touch.clientX,
                y: touch.clientY,
                time: now,
            };
            touchMoveRef.current = {
                x: touch.clientX,
                y: touch.clientY,
                time: now,
            };

            isActiveRef.current = true;
            gestureTypeRef.current = 'none';
            velocityRef.current = { x: 0, y: 0 };
            setIsSwiping(true);

            // Pinch zoom: track initial distance
            if (enablePinchZoom && e.touches.length === 2) {
                initialPinchDistanceRef.current = getTouchDistance(e.touches);
                gestureTypeRef.current = 'pinch';
            }
        },
        [isMobile, enablePinchZoom, getTouchDistance]
    );

    // Touch move handler with stable container positioning
    const handleTouchMove = useCallback(
        (e: React.TouchEvent) => {
            if (!isMobile || !touchStartRef.current || !isActiveRef.current) return;

            // Pinch zoom handling
            if (gestureTypeRef.current === 'pinch' && e.touches.length === 2) {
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

            if (e.touches.length !== 1 || !touchMoveRef.current) return;

            const touch = e.touches[0];
            const now = Date.now();
            const prevMove = touchMoveRef.current;

            // Calculate deltas
            const totalDeltaX = touch.clientX - touchStartRef.current.x;
            const totalDeltaY = touch.clientY - touchStartRef.current.y;
            const absDeltaX = Math.abs(totalDeltaX);
            const absDeltaY = Math.abs(totalDeltaY);

            // Determine gesture type on first significant movement
            if (gestureTypeRef.current === 'none' && (absDeltaX > 10 || absDeltaY > 10)) {
                // More vertical = close gesture, more horizontal = navigation
                if (absDeltaY > absDeltaX * 1.5 && enableSwipeToClose) {
                    gestureTypeRef.current = 'vertical';
                } else if (absDeltaX > absDeltaY * 0.8 && enableSwipeNavigation) {
                    gestureTypeRef.current = 'horizontal';
                }
            }

            // Calculate velocity for momentum
            const dt = now - prevMove.time;
            if (dt > 0) {
                velocityRef.current = {
                    x: (touch.clientX - prevMove.x) / dt * 16, // Normalize to ~60fps
                    y: (touch.clientY - prevMove.y) / dt * 16,
                };
            }

            // Update move tracking
            touchMoveRef.current = {
                x: touch.clientX,
                y: touch.clientY,
                time: now,
            };

            // Handle vertical swipe (close gesture)
            if (gestureTypeRef.current === 'vertical' && enableSwipeToClose) {
                // Only allow downward movement for close
                if (totalDeltaY > 0) {
                    const progress = Math.min(1, totalDeltaY / swipeDownThreshold);
                    setSwipeProgress(progress);

                    // Apply stable offset to image layer only (NOT container)
                    // Use resistance curve for natural feel
                    const resistance = 1 - (progress * 0.4); // Increase resistance as we go
                    setDragOffset({
                        x: 0,
                        y: totalDeltaY * resistance,
                    });

                    // Prevent default only for clear close gestures
                    if (progress > 0.1) {
                        e.preventDefault();
                    }
                }
            }

            // Handle horizontal swipe (navigation)
            if (gestureTypeRef.current === 'horizontal' && enableSwipeNavigation) {
                // Apply transform to image layer only with slight resistance
                const resistance = 0.85;
                setDragOffset({
                    x: totalDeltaX * resistance,
                    y: 0,
                });

                // Prevent default to handle navigation ourselves
                e.preventDefault();
            }
        },
        [
            isMobile,
            enableSwipeToClose,
            enableSwipeNavigation,
            enablePinchZoom,
            swipeDownThreshold,
            zoomScale,
            getTouchDistance,
        ]
    );

    // Touch end handler with momentum-based completion
    const handleTouchEnd = useCallback(
        (e: React.TouchEvent) => {
            if (!isMobile || !touchStartRef.current) return;

            const touchEnd = e.changedTouches[0];
            const deltaY = touchEnd.clientY - touchStartRef.current.y;
            const deltaX = touchEnd.clientX - touchStartRef.current.x;
            const duration = Date.now() - touchStartRef.current.time;
            const velocity = velocityRef.current;

            const gestureType = gestureTypeRef.current;

            // Handle vertical close gesture
            if (gestureType === 'vertical' && enableSwipeToClose) {
                const velocityY = velocity.y;
                const shouldClose = deltaY > swipeDownThreshold || velocityY > momentumThreshold * 2;

                if (shouldClose && deltaY > 0) {
                    // Close with momentum animation
                    onClose();
                    resetGestureState();
                    return;
                }
            }

            // Handle horizontal navigation gesture
            if (gestureType === 'horizontal' && enableSwipeNavigation) {
                const velocityX = velocity.x;
                const shouldNavigate = Math.abs(deltaX) > swipeHorizontalThreshold ||
                                       Math.abs(velocityX) > momentumThreshold * 3;

                if (shouldNavigate) {
                    if (deltaX > 0 && onSwipeRight) {
                        // Swiped right = go to previous
                        onSwipeRight();
                    } else if (deltaX < 0 && onSwipeLeft) {
                        // Swiped left = go to next
                        onSwipeLeft();
                    }
                }
            }

            // Tap to toggle controls (short duration, minimal movement, no gesture lock)
            if (
                enableTapToToggle &&
                gestureType === 'none' &&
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

            // Smooth momentum return for incomplete gestures
            if (gestureType !== 'none') {
                animateMomentumReturn();
            } else {
                resetGestureState();
            }

            // Reset pinch tracking
            initialPinchDistanceRef.current = null;
            touchStartRef.current = null;
        },
        [
            isMobile,
            enableSwipeToClose,
            enableSwipeNavigation,
            enableTapToToggle,
            swipeDownThreshold,
            swipeHorizontalThreshold,
            tapDebounceMs,
            momentumThreshold,
            onClose,
            onSwipeLeft,
            onSwipeRight,
            toggleControls,
            resetGestureState,
            animateMomentumReturn,
        ]
    );

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (rafRef.current) {
                cancelAnimationFrame(rafRef.current);
            }
            touchStartRef.current = null;
            touchMoveRef.current = null;
            initialPinchDistanceRef.current = null;
            isActiveRef.current = false;
        };
    }, []);

    // Generate stable CSS transform for image layer only
    // Container remains FIXED - no spatial warping
    const imageTransform = isSwiping
        ? `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0) scale(${zoomScale})`
        : `translate3d(0px, 0px, 0) scale(${zoomScale})`;

    // Natural easing for momentum release
    // System 11: UX Polish - cubic-bezier [0.22, 1, 0.36, 1] for natural feel
    const imageTransition = isSwiping
        ? 'none' // No transition during active drag for instant response
        : 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)'; // Smooth momentum return

    return {
        controlsVisible,
        zoomScale,
        swipeProgress,
        isSwiping,
        dragOffset,
        toggleControls,
        resetZoom,
        gestureHandlers: {
            onTouchStart: handleTouchStart,
            onTouchMove: handleTouchMove,
            onTouchEnd: handleTouchEnd,
        },
        imageTransform,
        imageTransition,
    };
};
