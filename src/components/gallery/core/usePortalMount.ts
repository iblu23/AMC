/**
 * Gallery Modal - Portal Mount Utility Hook
 *
 * Handles portal lifecycle, body scroll locking, and focus restoration.
 * Extracted from GalleryModal.tsx to be reusable across desktop/mobile variants.
 */

import { useEffect, useRef } from 'react';
import { UsePortalMountOptions } from './types';

/**
 * Manages portal mounting behavior for modal overlays.
 *
 * Responsibilities:
 * - Lock body scroll when modal opens
 * - Restore scroll when modal closes
 * - Store and restore focus on mount/unmount
 * - Focus initial element after mount (e.g., close button)
 *
 * @param options - Portal configuration
 *
 * @example
 * ```tsx
 * const closeButtonRef = useRef<HTMLButtonElement>(null);
 * const modalRef = usePortalMount({
 *   isOpen,
 *   onClose,
 *   initialFocusRef: closeButtonRef,
 * });
 * ```
 */
export const usePortalMount = ({ isOpen, onClose, initialFocusRef }: UsePortalMountOptions) => {
    const modalRef = useRef<HTMLDivElement>(null);
    const previousFocusRef = useRef<Element | null>(null);

    // Handle body scroll lock and focus management
    useEffect(() => {
        if (!isOpen) return;

        // Store current focus before opening modal
        previousFocusRef.current = document.activeElement;

        // Focus initial element after mount (e.g., close button)
        const focusTimeout = setTimeout(() => {
            if (initialFocusRef?.current) {
                initialFocusRef.current.focus();
            }
        }, 100);

        // Lock body scroll
        document.body.style.overflow = 'hidden';

        // Reset modal scroll position
        modalRef.current?.scrollTo({ top: 0, behavior: 'auto' });

        // Cleanup on unmount
        return () => {
            clearTimeout(focusTimeout);
            document.body.style.overflow = '';

            // Restore focus to element that opened modal
            if (previousFocusRef.current instanceof HTMLElement) {
                previousFocusRef.current.focus();
            }
        };
    }, [isOpen, initialFocusRef]);

    // Handle Escape key to close modal
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    return modalRef;
};
