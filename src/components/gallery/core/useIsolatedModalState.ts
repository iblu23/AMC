/**
 * Gallery Modal - Isolated Modal State Hook
 *
 * Isolates modal state management from gallery grid components to prevent
 * unnecessary re-renders when modal opens/closes.
 *
 * System 10: Performance Optimization - Prevents gallery grid re-render on modal state change
 * System 11: UX Polish - Faster modal open, smoother interactions
 *
 * @example
 * ```tsx
 * // In parent component
 * const { modalState, openModal, closeModal } = useIsolatedModalState();
 *
 * // Gallery grid is memoized and won't re-render when modal opens
 * <GalleryGrid onImageClick={openModal} />
 *
 * // Modal renders independently
 * <GalleryModal
 *   isOpen={modalState.isOpen}
 *   initialIndex={modalState.initialIndex}
 *   onClose={closeModal}
 * />
 * ```
 */

import { Fragment, createElement, memo, useCallback, useState } from 'react';
import type { ReactNode } from 'react';

export interface ModalState {
    isOpen: boolean;
    initialIndex: number;
}

export interface UseIsolatedModalStateReturn {
    modalState: ModalState;
    openModal: (index: number) => void;
    closeModal: () => void;
}

/**
 * Hook that isolates modal state from parent components.
 * Returns stable callbacks that won't cause child re-renders.
 */
export const useIsolatedModalState = (): UseIsolatedModalStateReturn => {
    const [modalState, setModalState] = useState<ModalState>({
        isOpen: false,
        initialIndex: 0,
    });

    // Stable callback - reference never changes
    const openModal = useCallback((index: number) => {
        setModalState({ isOpen: true, initialIndex: index });
    }, []);

    // Stable callback - reference never changes
    const closeModal = useCallback(() => {
        setModalState((prev) => ({ ...prev, isOpen: false }));
    }, []);

    return {
        modalState,
        openModal,
        closeModal,
    };
};

/**
 * Props for GalleryModalContainer
 */
interface GalleryModalContainerProps {
    children: ReactNode;
    modal: ReactNode;
}

/**
 * Container that isolates modal rendering from gallery grid.
 * The children (gallery grid) won't re-render when modal state changes.
 */
export const GalleryModalContainer = memo(({ children, modal }: GalleryModalContainerProps) => {
    return createElement(Fragment, null, children, modal);
});
GalleryModalContainer.displayName = 'GalleryModalContainer';
