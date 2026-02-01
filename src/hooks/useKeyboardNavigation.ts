import { useEffect, useCallback } from 'react';

interface UseKeyboardNavigationOptions {
    onEscape?: () => void;
    onEnter?: () => void;
    onArrowUp?: () => void;
    onArrowDown?: () => void;
    onArrowLeft?: () => void;
    onArrowRight?: () => void;
    onTab?: () => void;
    enabled?: boolean;
}

export const useKeyboardNavigation = (options: UseKeyboardNavigationOptions): void => {
    const {
        onEscape,
        onEnter,
        onArrowUp,
        onArrowDown,
        onArrowLeft,
        onArrowRight,
        onTab,
        enabled = true,
    } = options;

    const handleKeyDown = useCallback(
        (event: KeyboardEvent) => {
            if (!enabled) return;

            switch (event.key) {
                case 'Escape':
                    onEscape?.();
                    break;
                case 'Enter':
                    onEnter?.();
                    break;
                case 'ArrowUp':
                    event.preventDefault();
                    onArrowUp?.();
                    break;
                case 'ArrowDown':
                    event.preventDefault();
                    onArrowDown?.();
                    break;
                case 'ArrowLeft':
                    onArrowLeft?.();
                    break;
                case 'ArrowRight':
                    onArrowRight?.();
                    break;
                case 'Tab':
                    onTab?.();
                    break;
            }
        },
        [enabled, onEscape, onEnter, onArrowUp, onArrowDown, onArrowLeft, onArrowRight, onTab]
    );

    useEffect(() => {
        if (enabled) {
            window.addEventListener('keydown', handleKeyDown);
            return () => window.removeEventListener('keydown', handleKeyDown);
        }
        return undefined;
    }, [enabled, handleKeyDown]);
};
