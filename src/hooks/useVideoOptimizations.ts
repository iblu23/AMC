'use client';

import { useEffect, useState, useRef, useCallback } from 'react';

export type NetworkEffectiveType = '4g' | '3g' | '2g' | 'slow-2g' | 'unknown';
export type VideoQuality = 'high' | 'medium' | 'low' | 'auto';

interface NetworkInformation extends EventTarget {
    effectiveType?: NetworkEffectiveType;
    saveData?: boolean;
    downlink?: number;
    rtt?: number;
    addEventListener(type: 'change', listener: () => void): void;
    removeEventListener(type: 'change', listener: () => void): void;
}

interface NavigatorWithConnection extends Navigator {
    connection?: NetworkInformation;
    mozConnection?: NetworkInformation;
    webkitConnection?: NetworkInformation;
}

/**
 * Detect network quality and return recommended preload strategy
 * for mobile-first video optimization.
 */
export function useNetworkQuality() {
    const [quality, setQuality] = useState<NetworkEffectiveType>('unknown');
    const [saveData, setSaveData] = useState(false);

    useEffect(() => {
        const nav = navigator as NavigatorWithConnection;
        const connection = nav.connection || nav.mozConnection || nav.webkitConnection;

        if (!connection) {
            setQuality('unknown');
            return;
        }

        const updateQuality = () => {
            setQuality(connection.effectiveType || 'unknown');
            setSaveData(connection.saveData ?? false);
        };

        updateQuality();
        connection.addEventListener('change', updateQuality);

        return () => {
            connection.removeEventListener('change', updateQuality);
        };
    }, []);

    // Derive recommended preload strategy
    const recommendedPreload: 'none' | 'metadata' | 'auto' =
        saveData || quality === 'slow-2g' || quality === '2g'
            ? 'none'
            : quality === '3g'
              ? 'metadata'
              : 'metadata'; // Even on 4g, metadata is safer for CWV

    return { quality, saveData, recommendedPreload };
}

/**
 * Intersection Observer for lazy video initialization.
 * Only load video when it's near the viewport.
 */
export function useVideoIntersection(
    threshold: number = 0.1,
    rootMargin: string = '200px'
): [React.RefObject<HTMLElement | null>, boolean] {
    const ref = useRef<HTMLElement | null>(null);
    const [isIntersecting, setIsIntersecting] = useState(false);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry && entry.isIntersecting) {
                    setIsIntersecting(true);
                    // Once visible, keep it loaded (don't unload)
                    observer.disconnect();
                }
            },
            { threshold, rootMargin }
        );

        observer.observe(element);

        return () => {
            observer.disconnect();
        };
    }, [threshold, rootMargin]);

    return [ref, isIntersecting];
}

/**
 * Picture-in-Picture support detection and controls.
 */
export function usePictureInPicture(videoRef: React.RefObject<HTMLVideoElement | null>) {
    const [isPiPSupported, setIsPiPSupported] = useState(false);
    const [isPiPActive, setIsPiPActive] = useState(false);

    useEffect(() => {
        setIsPiPSupported('pictureInPictureEnabled' in document);
    }, []);

    useEffect(() => {
        const handleEnterPiP = () => setIsPiPActive(true);
        const handleLeavePiP = () => setIsPiPActive(false);

        const video = videoRef.current;
        if (!video) return;

        video.addEventListener('enterpictureinpicture', handleEnterPiP);
        video.addEventListener('leavepictureinpicture', handleLeavePiP);

        return () => {
            video.removeEventListener('enterpictureinpicture', handleEnterPiP);
            video.removeEventListener('leavepictureinpicture', handleLeavePiP);
        };
    }, [videoRef]);

    const togglePiP = useCallback(async () => {
        const video = videoRef.current;
        if (!video || !isPiPSupported) return;

        try {
            if (document.pictureInPictureElement) {
                await document.exitPictureInPicture();
            } else {
                await video.requestPictureInPicture();
            }
        } catch (error) {
            // PiP may be blocked by user gesture policy or browser settings
            if (process.env.NODE_ENV !== 'production') {
                // eslint-disable-next-line no-console
                console.warn('[PiP] Failed to toggle:', error);
            }
        }
    }, [videoRef, isPiPSupported]);

    return { isPiPSupported, isPiPActive, togglePiP };
}

/**
 * Touch gesture handler for mobile video control.
 * Double-tap left/right to seek ±10s.
 */
export function useVideoTouchGestures(
    videoRef: React.RefObject<HTMLVideoElement | null>,
    enabled: boolean = true
) {
    const lastTapRef = useRef<{ time: number; x: number } | null>(null);

    const handleTouchEnd = useCallback(
        (event: TouchEvent) => {
            if (!enabled || !videoRef.current) return;

            const touch = event.changedTouches[0];
            if (!touch) return;

            const now = Date.now();
            const lastTap = lastTapRef.current;
            const video = videoRef.current;
            const rect = video.getBoundingClientRect();
            const tapX = touch.clientX - rect.left;
            const videoWidth = rect.width;

            // Double-tap detection: within 300ms and similar X position
            if (lastTap && now - lastTap.time < 300 && Math.abs(tapX - lastTap.x) < 50) {
                // Double tap detected: seek based on side
                if (tapX < videoWidth / 3) {
                    // Left third: seek backward 10s
                    video.currentTime = Math.max(0, video.currentTime - 10);
                } else if (tapX > (videoWidth * 2) / 3) {
                    // Right third: seek forward 10s
                    video.currentTime = Math.min(
                        video.duration || Number.MAX_SAFE_INTEGER,
                        video.currentTime + 10
                    );
                }
                lastTapRef.current = null;
            } else {
                lastTapRef.current = { time: now, x: tapX };
            }
        },
        [enabled, videoRef]
    );

    useEffect(() => {
        const video = videoRef.current;
        if (!video || !enabled) return;

        video.addEventListener('touchend', handleTouchEnd, { passive: true });

        return () => {
            video.removeEventListener('touchend', handleTouchEnd);
        };
    }, [videoRef, enabled, handleTouchEnd]);
}

/**
 * Detect if device is mobile based on screen width and touch capability.
 */
export function useIsMobile(): boolean {
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkMobile = () => {
            const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
            const isSmallScreen = window.innerWidth < 768;
            setIsMobile(hasTouch && isSmallScreen);
        };

        checkMobile();
        window.addEventListener('resize', checkMobile);

        return () => {
            window.removeEventListener('resize', checkMobile);
        };
    }, []);

    return isMobile;
}
