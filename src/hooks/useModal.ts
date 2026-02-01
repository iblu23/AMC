import { useState, useEffect, useRef, useCallback } from 'react';

interface UseModalOptions {
    onOpen?: () => void;
    onClose?: () => void;
    closeOnEscape?: boolean;
    restoreFocus?: boolean;
}

export const useModal = (options: UseModalOptions = {}) => {
    const {
        onOpen,
        onClose,
        closeOnEscape = true,
        restoreFocus = true,
    } = options;

    const [isOpen, setIsOpen] = useState(false);
    const previousFocusRef = useRef<Element | null>(null);

    const open = useCallback(() => {
        if (restoreFocus) {
            previousFocusRef.current = document.activeElement;
        }
        document.body.style.overflow = 'hidden';
        setIsOpen(true);
        onOpen?.();
    }, [onOpen, restoreFocus]);

    const close = useCallback(() => {
        document.body.style.overflow = '';
        setIsOpen(false);
        if (restoreFocus) {
            setTimeout(() => {
                (previousFocusRef.current as HTMLElement)?.focus();
            }, 100);
        }
        onClose?.();
    }, [onClose, restoreFocus]);

    const toggle = useCallback(() => {
        if (isOpen) {
            close();
        } else {
            open();
        }
    }, [isOpen, open, close]);

    useEffect(() => {
        if (!closeOnEscape || !isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                close();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, close, closeOnEscape]);

    useEffect(() => {
        return () => {
            if (isOpen) {
                document.body.style.overflow = '';
            }
        };
    }, [isOpen]);

    return {
        isOpen,
        open,
        close,
        toggle,
        previousFocusRef,
    };
};
