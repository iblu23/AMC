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
    const scrollYRef = useRef<number>(0);
    const scrollbarWidthRef = useRef<number>(0);
    const isMobileRef = useRef<boolean>(false);
    const originalStylesRef = useRef<{
        position: string;
        top: string;
        width: string;
        overflow: string;
        paddingRight: string;
    } | null>(null);

    // Handle body scroll lock and focus management
    useEffect(() => {
        if (!isOpen) return;

        // Detect mobile/touch devices (iOS Safari, Android Chrome)
        const isMobile = window.matchMedia('(pointer: coarse)').matches ||
                        window.matchMedia('(hover: none)').matches ||
                        /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
        isMobileRef.current = isMobile;

        // Store current focus before opening modal
        previousFocusRef.current = document.activeElement;

        // Save current scroll position - use pageYOffset for iOS Safari compatibility
        scrollYRef.current = window.pageYOffset || document.documentElement.scrollTop || 0;

        // Calculate scrollbar width for desktop compensation
        scrollbarWidthRef.current = window.innerWidth - document.documentElement.clientWidth;

        // Store original body styles
        const body = document.body;
        const html = document.documentElement;
        originalStylesRef.current = {
            position: body.style.position,
            top: body.style.top,
            width: body.style.width,
            overflow: body.style.overflow,
            paddingRight: body.style.paddingRight,
        };

        if (isMobile) {
            // MOBILE: Fixed positioning prevents scroll on iOS Safari
            body.style.position = 'fixed';
            body.style.top = `-${scrollYRef.current}px`;
            body.style.left = '0';
            body.style.right = '0';
            body.style.width = '100%';
            body.style.overflow = 'hidden';
            body.style.touchAction = 'none'; // Prevent touch scrolling

            // Also lock html element for iOS Safari
            html.style.overflow = 'hidden';
            html.style.touchAction = 'none';
        } else {
            // DESKTOP: Simple overflow hidden preserves centering
            body.style.overflow = 'hidden';
        }

        // Add scrollbar width compensation to prevent layout shift
        if (scrollbarWidthRef.current > 0) {
            body.style.paddingRight = `${scrollbarWidthRef.current}px`;
        }

        // Focus initial element after mount (e.g., close button)
        const focusTimeout = setTimeout(() => {
            if (initialFocusRef?.current) {
                initialFocusRef.current.focus();
            }
        }, 100);

        // Reset modal scroll position
        modalRef.current?.scrollTo({ top: 0, behavior: 'auto' });

        // Cleanup: restore scroll and styles
        return () => {
            clearTimeout(focusTimeout);

            const savedScrollY = scrollYRef.current;
            const wasMobile = isMobileRef.current;
            const savedStyles = originalStylesRef.current;

            // Restore original body styles
            if (savedStyles) {
                body.style.position = savedStyles.position;
                body.style.top = savedStyles.top;
                body.style.left = '';
                body.style.right = '';
                body.style.width = savedStyles.width;
                body.style.overflow = savedStyles.overflow;
                body.style.paddingRight = savedStyles.paddingRight;
                body.style.touchAction = '';
            }

            // Restore html element styles (mobile only)
            if (wasMobile) {
                html.style.overflow = '';
                html.style.touchAction = '';
            }

            // Restore scroll position (mobile only - desktop never changed it)
            // Use requestAnimationFrame to ensure styles are applied before scrolling
            if (wasMobile) {
                requestAnimationFrame(() => {
                    window.scrollTo({
                        top: savedScrollY,
                        left: 0,
                        behavior: 'auto',
                    });
                });
            }

            // Restore focus to element that opened modal, then release the ref
            if (previousFocusRef.current instanceof HTMLElement) {
                previousFocusRef.current.focus();
            }
            previousFocusRef.current = null;
        };
    }, [isOpen, initialFocusRef]);

    // Cleanup on unmount: ensure styles are always restored
    useEffect(() => {
        return () => {
            const savedStyles = originalStylesRef.current;
            const wasMobile = isMobileRef.current;
            const savedScrollY = scrollYRef.current;

            if (savedStyles) {
                const body = document.body;
                const html = document.documentElement;

                body.style.position = savedStyles.position;
                body.style.top = savedStyles.top;
                body.style.left = '';
                body.style.right = '';
                body.style.width = savedStyles.width;
                body.style.overflow = savedStyles.overflow;
                body.style.paddingRight = savedStyles.paddingRight;
                body.style.touchAction = '';

                // Restore html element styles (mobile only)
                if (wasMobile) {
                    html.style.overflow = '';
                    html.style.touchAction = '';
                }

                // Restore scroll position for mobile if needed
                if (wasMobile) {
                    requestAnimationFrame(() => {
                        window.scrollTo({
                            top: savedScrollY,
                            left: 0,
                            behavior: 'auto',
                        });
                    });
                }
            }

            // Reset refs
            isMobileRef.current = false;
            originalStylesRef.current = null;
        };
    }, []);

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
