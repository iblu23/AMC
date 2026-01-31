import {useEffect, useCallback} from 'react';

export const useKeyboardNavigation = (options) => {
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
        (event) => {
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
    }, [enabled, handleKeyDown]);
};
