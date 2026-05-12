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

import { useEffect, useRef } from 'react';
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
 * Build the /_next/image URL for a given src and display width.
 * Routes through Next.js image optimization (AVIF/WebP negotiation, CDN caching).
 */
function nextImageUrl(src: string, width: number): string {
    if (!src) return src;
    // Already a Next.js optimized URL — don't double-wrap
    if (src.startsWith('/_next/image')) return src;
    return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=85`;
}

/**
 * Inject a <link rel="preload"> tag for an image URL.
 * Uses imagesrcset with 1× and 2× for retina support.
 * Returns the injected element for cleanup.
 */
function injectPreloadLink(src: string, isMobile: boolean): HTMLLinkElement | null {
    if (typeof document === 'undefined' || !src) return null;

    // Deduplicate: skip if an equivalent preload already exists
    const existing = document.head.querySelector<HTMLLinkElement>(
        `link[rel="preload"][data-gallery-preload="${CSS.escape(src)}"]`
    );
    if (existing) return null;

    const displayWidth = isMobile ? 828 : 1280;
    const retinaWidth = isMobile ? 1656 : 2560;

    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.setAttribute('imagesrcset', `${nextImageUrl(src, displayWidth)} 1x, ${nextImageUrl(src, retinaWidth)} 2x`);
    link.setAttribute('imagesizes', isMobile ? '100vw' : '(max-width: 1480px) 90vw, 1280px');
    link.setAttribute('fetchpriority', 'low');
    link.setAttribute('data-gallery-preload', src);

    document.head.appendChild(link);
    return link;
}

/**
 * Preload adjacent images for smoother navigation.
 *
 * Uses <link rel="preload" imagesrcset> to route through Next.js image
 * optimization (AVIF/WebP, CDN caching). Skips on slow connections.
 * Desktop gets more preload range. Mobile gets conservative range.
 *
 * @param options - Preload configuration
 */
export const useImagePreload = ({
    images,
    currentIndex,
    isOpen,
    desktopRange = 2,
    mobileRange = 1,
}: ImagePreloadOptions): void => {
    const { isMobile } = useDeviceCapabilities();
    const injectedLinksRef = useRef<HTMLLinkElement[]>([]);

    useEffect(() => {
        if (!isOpen || images.length === 0) return;

        // Skip preloading on slow connections to preserve bandwidth
        if (typeof navigator !== 'undefined') {
            const conn = (navigator as Navigator & { connection?: { effectiveType?: string; saveData?: boolean } }).connection;
            if (conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') {
                return;
            }
        }

        const range = isMobile ? mobileRange : desktopRange;

        const indicesToPreload: number[] = [];
        for (let offset = 1; offset <= range; offset++) {
            indicesToPreload.push((currentIndex - offset + images.length) % images.length);
            indicesToPreload.push((currentIndex + offset) % images.length);
        }

        const newLinks: HTMLLinkElement[] = [];
        for (const index of indicesToPreload) {
            const url = images[index];
            if (!url) continue;
            const link = injectPreloadLink(url, isMobile);
            if (link) newLinks.push(link);
        }

        injectedLinksRef.current = newLinks;

        return () => {
            for (const link of injectedLinksRef.current) {
                link.parentNode?.removeChild(link);
            }
            injectedLinksRef.current = [];
        };
    }, [images, currentIndex, isOpen, isMobile, mobileRange, desktopRange]);
};
