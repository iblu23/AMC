/**
 * Gallery Modal - Core Type Definitions
 *
 * Shared TypeScript interfaces for device-agnostic gallery logic.
 * Used by both desktop and mobile presentation layers.
 */

import { PanInfo } from 'framer-motion';

/**
 * Normalized gallery image with optional metadata
 */
export interface GalleryImage {
    url: string;
    alt?: string;
    width?: number;
    height?: number;
    thumbnailUrl?: string;
}

/**
 * Base props for all gallery modal variants (desktop/mobile)
 */
export interface GalleryModalBaseProps {
    /** Array of image URLs or GalleryImage objects */
    images: string[] | GalleryImage[];

    /** Optional alt text array (fallback if GalleryImage.alt not provided) */
    imageAlts?: string[];

    /** Initial image index to display */
    initialIndex: number;

    /** Modal open state */
    isOpen: boolean;

    /** Close modal callback */
    onClose: () => void;

    /** Optional Framer Motion shared layout prefix for animations */
    sharedLayoutPrefix?: string;
}

/**
 * Gallery navigation state
 */
export interface GalleryNavigationState {
    /** Current active image index */
    currentIndex: number;

    /** Animation direction: -1 (prev), 0 (none), 1 (next) */
    direction: number;
}

/**
 * Gallery navigation actions
 */
export interface GalleryNavigationActions {
    /** Navigate to next image */
    showNext: () => void;

    /** Navigate to previous image */
    showPrev: () => void;

    /** Navigate to specific index */
    goToIndex: (index: number) => void;

    /** Handle drag/swipe end event */
    handleDragEnd: (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void;
}

/**
 * Combined navigation state and actions
 */
export type UseGalleryStateReturn = GalleryNavigationState & GalleryNavigationActions;

/**
 * Options for useGalleryState hook
 */
export interface UseGalleryStateOptions {
    /** Total number of images in gallery */
    totalImages: number;

    /** Initial image index */
    initialIndex?: number;

    /** Whether gallery is currently open */
    isOpen?: boolean;

    /** Swipe threshold in pixels (default: 50) */
    swipeThreshold?: number;

    /** Enable keyboard navigation (default: true) */
    enableKeyboardNav?: boolean;

    /** Callback when Escape key is pressed */
    onClose?: () => void;
}

/**
 * Options for usePortalMount hook
 */
export interface UsePortalMountOptions {
    /** Whether portal is mounted */
    isOpen: boolean;

    /** Callback when portal should close */
    onClose: () => void;

    /** Element to focus when portal opens */
    initialFocusRef?: React.RefObject<HTMLElement>;
}

/**
 * Device context for responsive behavior
 */
export interface DeviceContext {
    /** Is mobile viewport (< 768px) */
    isMobile: boolean;

    /** Is tablet viewport (768px - 1024px) */
    isTablet: boolean;

    /** Is desktop viewport (>= 1024px) */
    isDesktop: boolean;

    /** User prefers reduced motion */
    prefersReducedMotion: boolean;
}
