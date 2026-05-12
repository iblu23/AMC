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
    onClose: () => void;
    onSwipeLeft?: () => void;
    onSwipeRight?: () => void;
    enableSwipeToClose?: boolean;
    enableSwipeNavigation?: boolean;
    enableTapToToggle?: boolean;
    enablePinchZoom?: boolean;
    swipeDownThreshold?: number;
    swipeHorizontalThreshold?: number;
    tapDebounceMs?: number;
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

    /** Ref to attach to the image layer DOM node for direct transform writes during gestures */
    imageNodeRef: React.RefObject<HTMLElement | null>;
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

    // Coarse React state — drives CSS classes / custom properties, not per-pixel
    const [controlsVisible, setControlsVisible] = useState(true);
    const [zoomScale, setZoomScale] = useState(1.0);
    const [swipeProgress, setSwipeProgress] = useState(0);
    const [isSwiping, setIsSwiping] = useState(false);

    // dragOffset as ref only — written directly to DOM, zero React renders during drag
    const dragOffsetRef = useRef({ x: 0, y: 0 });

    // Stable config ref — prevents handler recreation when parent re-renders
    const configRef = useRef({
        onClose, onSwipeLeft, onSwipeRight,
        enableSwipeToClose, enableSwipeNavigation, enableTapToToggle, enablePinchZoom,
        swipeDownThreshold, swipeHorizontalThreshold, tapDebounceMs, momentumThreshold,
    });
    useEffect(() => {
        configRef.current = {
            onClose, onSwipeLeft, onSwipeRight,
            enableSwipeToClose, enableSwipeNavigation, enableTapToToggle, enablePinchZoom,
            swipeDownThreshold, swipeHorizontalThreshold, tapDebounceMs, momentumThreshold,
        };
    });

    // Touch tracking refs
    const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
    const touchMoveRef = useRef<{ x: number; y: number; time: number } | null>(null);
    const velocityRef = useRef({ x: 0, y: 0 });
    const lastTapRef = useRef<number>(0);
    const initialPinchDistanceRef = useRef<number | null>(null);
    // Mirrors zoomScale state so pinch handler never needs it in deps
    const zoomScaleRef = useRef(1.0);
    const gestureTypeRef = useRef<'none' | 'vertical' | 'horizontal' | 'pinch'>('none');
    const rafRef = useRef<number | null>(null);
    // Stores latest touch coords for RAF batching — only newest position applied per frame
    const pendingTouchRef = useRef<{ clientX: number; clientY: number } | null>(null);
    const isActiveRef = useRef(false);

    // DOM ref for the image layer — transforms written here directly, bypassing React
    const imageNodeRef = useRef<HTMLElement | null>(null);

    const applyNodeTransform = useCallback(
        (x: number, y: number, scale: number, transition: string) => {
            const node = imageNodeRef.current;
            if (!node) return;
            node.style.transition = transition;
            node.style.transform = `translate3d(${x}px, ${y}px, 0) scale3d(${scale}, ${scale}, 1)`;
        },
        []
    );

    const toggleControls = useCallback(() => {
        setControlsVisible((prev) => !prev);
    }, []);

    const resetZoom = useCallback(() => {
        zoomScaleRef.current = 1.0;
        setZoomScale(1.0);
    }, []);

    const getTouchDistance = useCallback((touches: React.TouchList): number => {
        if (touches.length < 2) return 0;
        const dx = touches[0].clientX - touches[1].clientX;
        const dy = touches[0].clientY - touches[1].clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }, []);

    const resetGestureState = useCallback(() => {
        if (rafRef.current) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        }
        isActiveRef.current = false;
        gestureTypeRef.current = 'none';
        pendingTouchRef.current = null;
        dragOffsetRef.current = { x: 0, y: 0 };
        velocityRef.current = { x: 0, y: 0 };
        setIsSwiping(false);
        setSwipeProgress(0);
        applyNodeTransform(0, 0, zoomScaleRef.current, 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)');
    }, [applyNodeTransform]);

    // RAF-driven momentum decay — writes directly to DOM, no setState per frame
    const animateMomentumReturn = useCallback(() => {
        if (!isActiveRef.current) return;

        const decay = 0.85;
        const minVelocity = 0.5;

        velocityRef.current.x *= decay;
        velocityRef.current.y *= decay;
        dragOffsetRef.current.x *= decay;
        dragOffsetRef.current.y *= decay;

        applyNodeTransform(
            dragOffsetRef.current.x,
            dragOffsetRef.current.y,
            zoomScaleRef.current,
            'none',
        );

        if (
            Math.abs(velocityRef.current.x) > minVelocity ||
            Math.abs(velocityRef.current.y) > minVelocity
        ) {
            rafRef.current = requestAnimationFrame(animateMomentumReturn);
        } else {
            resetGestureState();
        }
    }, [applyNodeTransform, resetGestureState]);

    // RAF flush — processes the latest pending touch position, once per frame
    const flushMove = useCallback(() => {
        rafRef.current = null;
        const pending = pendingTouchRef.current;
        if (!pending || !touchStartRef.current || !isActiveRef.current) return;
        pendingTouchRef.current = null;

        const { clientX, clientY } = pending;
        const cfg = configRef.current;
        const totalDeltaX = clientX - touchStartRef.current.x;
        const totalDeltaY = clientY - touchStartRef.current.y;

        if (gestureTypeRef.current === 'vertical' && cfg.enableSwipeToClose && totalDeltaY > 0) {
            const progress = Math.min(1, totalDeltaY / cfg.swipeDownThreshold);
            const y = totalDeltaY * (1 - progress * 0.4);
            dragOffsetRef.current = { x: 0, y };
            applyNodeTransform(0, y, zoomScaleRef.current, 'none');
            setSwipeProgress(progress);
        } else if (gestureTypeRef.current === 'horizontal' && cfg.enableSwipeNavigation) {
            const x = totalDeltaX * 0.85;
            dragOffsetRef.current = { x, y: 0 };
            applyNodeTransform(x, 0, zoomScaleRef.current, 'none');
        }
    }, [applyNodeTransform]);

    const handleTouchStart = useCallback(
        (e: React.TouchEvent) => {
            if (!isMobile) return;

            if (rafRef.current) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }

            const touch = e.touches[0];
            const now = Date.now();

            touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: now };
            touchMoveRef.current = { x: touch.clientX, y: touch.clientY, time: now };
            pendingTouchRef.current = null;
            dragOffsetRef.current = { x: 0, y: 0 };
            isActiveRef.current = true;
            gestureTypeRef.current = 'none';
            velocityRef.current = { x: 0, y: 0 };
            setIsSwiping(true);

            if (enablePinchZoom && e.touches.length === 2) {
                initialPinchDistanceRef.current = getTouchDistance(e.touches);
                gestureTypeRef.current = 'pinch';
            }
        },
        [isMobile, enablePinchZoom, getTouchDistance]
    );

    const handleTouchMove = useCallback(
        (e: React.TouchEvent) => {
            if (!isMobile || !touchStartRef.current || !isActiveRef.current) return;

            if (gestureTypeRef.current === 'pinch' && e.touches.length === 2) {
                const currentDistance = getTouchDistance(e.touches);
                const initialDistance = initialPinchDistanceRef.current;
                if (initialDistance && initialDistance > 0) {
                    const newScale = Math.max(1.0, Math.min(3.0, (currentDistance / initialDistance) * zoomScaleRef.current));
                    zoomScaleRef.current = newScale;
                    setZoomScale(newScale);
                    applyNodeTransform(dragOffsetRef.current.x, dragOffsetRef.current.y, newScale, 'none');
                }
                return;
            }

            if (e.touches.length !== 1 || !touchMoveRef.current) return;

            const touch = e.touches[0];
            const now = Date.now();
            const prevMove = touchMoveRef.current;
            const cfg = configRef.current;

            const totalDeltaX = touch.clientX - touchStartRef.current.x;
            const totalDeltaY = touch.clientY - touchStartRef.current.y;
            const absDeltaX = Math.abs(totalDeltaX);
            const absDeltaY = Math.abs(totalDeltaY);

            // Lock gesture direction on first significant movement
            if (gestureTypeRef.current === 'none' && (absDeltaX > 10 || absDeltaY > 10)) {
                if (absDeltaY > absDeltaX * 1.5 && cfg.enableSwipeToClose) {
                    gestureTypeRef.current = 'vertical';
                } else if (absDeltaX > absDeltaY * 0.8 && cfg.enableSwipeNavigation) {
                    gestureTypeRef.current = 'horizontal';
                }
            }

            // Velocity for momentum (normalized to ~60fps)
            const dt = now - prevMove.time;
            if (dt > 0) {
                velocityRef.current = {
                    x: (touch.clientX - prevMove.x) / dt * 16,
                    y: (touch.clientY - prevMove.y) / dt * 16,
                };
            }

            touchMoveRef.current = { x: touch.clientX, y: touch.clientY, time: now };

            // Gate preventDefault to locked gesture directions only (avoids passive-listener warnings)
            const type = gestureTypeRef.current;
            if (type === 'vertical' && cfg.enableSwipeToClose && totalDeltaY > 0) {
                const progress = Math.min(1, totalDeltaY / cfg.swipeDownThreshold);
                if (progress > 0.1) e.preventDefault();
            } else if (type === 'horizontal' && cfg.enableSwipeNavigation) {
                e.preventDefault();
            }

            // RAF batch: store latest position, schedule one flush per frame
            pendingTouchRef.current = { clientX: touch.clientX, clientY: touch.clientY };
            if (rafRef.current === null) {
                rafRef.current = requestAnimationFrame(flushMove);
            }
        },
        [isMobile, enablePinchZoom, getTouchDistance, applyNodeTransform, flushMove]
    );

    const handleTouchEnd = useCallback(
        (e: React.TouchEvent) => {
            if (!isMobile || !touchStartRef.current) return;

            // Cancel any pending RAF move flush
            if (rafRef.current) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }
            pendingTouchRef.current = null;

            const touchEnd = e.changedTouches[0];
            const deltaY = touchEnd.clientY - touchStartRef.current.y;
            const deltaX = touchEnd.clientX - touchStartRef.current.x;
            const duration = Date.now() - touchStartRef.current.time;
            const velocity = velocityRef.current;
            const gestureType = gestureTypeRef.current;
            const cfg = configRef.current;

            if (gestureType === 'vertical' && cfg.enableSwipeToClose) {
                const shouldClose = deltaY > cfg.swipeDownThreshold || velocity.y > cfg.momentumThreshold * 2;
                if (shouldClose && deltaY > 0) {
                    cfg.onClose();
                    resetGestureState();
                    return;
                }
            }

            if (gestureType === 'horizontal' && cfg.enableSwipeNavigation) {
                const shouldNavigate =
                    Math.abs(deltaX) > cfg.swipeHorizontalThreshold ||
                    Math.abs(velocity.x) > cfg.momentumThreshold * 3;
                if (shouldNavigate) {
                    if (deltaX > 0 && cfg.onSwipeRight) cfg.onSwipeRight();
                    else if (deltaX < 0 && cfg.onSwipeLeft) cfg.onSwipeLeft();
                }
            }

            if (
                cfg.enableTapToToggle &&
                gestureType === 'none' &&
                duration < cfg.tapDebounceMs &&
                Math.abs(deltaX) < 10 &&
                Math.abs(deltaY) < 10
            ) {
                const now = Date.now();
                if (now - lastTapRef.current > 250) {
                    toggleControls();
                    lastTapRef.current = now;
                }
            }

            if (gestureType !== 'none') {
                isActiveRef.current = true; // keep active for momentum loop
                animateMomentumReturn();
            } else {
                resetGestureState();
            }

            initialPinchDistanceRef.current = null;
            touchStartRef.current = null;
        },
        [isMobile, toggleControls, resetGestureState, animateMomentumReturn]
    );

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            touchStartRef.current = null;
            touchMoveRef.current = null;
            initialPinchDistanceRef.current = null;
            isActiveRef.current = false;
        };
    }, []);

    // Static baseline transform returned to DesktopGalleryModal.
    // During an active gesture the image node is mutated directly via applyNodeTransform,
    // so the React inline style is only the post-gesture resting value.
    const imageTransform = `translate3d(0px, 0px, 0) scale3d(${zoomScale}, ${zoomScale}, 1)`;
    const imageTransition = isSwiping
        ? 'none'
        : 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)';

    return {
        controlsVisible,
        zoomScale,
        swipeProgress,
        isSwiping,
        dragOffset: dragOffsetRef.current,
        toggleControls,
        resetZoom,
        gestureHandlers: {
            onTouchStart: handleTouchStart,
            onTouchMove: handleTouchMove,
            onTouchEnd: handleTouchEnd,
        },
        imageTransform,
        imageTransition,
        imageNodeRef,
    };
};
