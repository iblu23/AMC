/**
 * @file src/design-system/a11y/FocusTrap.tsx
 * @description Constrains keyboard focus to the component's subtree.
 * Required for modal dialogs, drawers, and consultation sheets.
 *
 * WCAG 2.1.2 (No Keyboard Trap) requires that trapped focus is intentional
 * and always escapable via Escape or an explicit close action.
 *
 * Implementation: pure React — no external dep. Uses focusable-elements
 * query directly on the container ref.
 */

'use client';

import React, { useRef, useEffect, useCallback } from 'react';

interface FocusTrapProps {
    /** Whether the trap is currently active. */
    active: boolean;
    /** Child content. Must include at least one focusable element. */
    children: React.ReactNode;
    /** Called when Escape is pressed; use to close the owning layer. */
    onEscape?: () => void;
    /** Element to return focus to when trap deactivates. */
    returnFocusRef?: React.RefObject<HTMLElement | null>;
}

/** DOM query for all natively focusable elements. */
const FOCUSABLE = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
    'details > summary',
].join(',');

/**
 * @example
 * <FocusTrap active={isOpen} onEscape={() => setOpen(false)}>
 *   <dialog>…</dialog>
 * </FocusTrap>
 */
export function FocusTrap({ active, children, onEscape, returnFocusRef }: FocusTrapProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const previousFocusRef = useRef<Element | null>(null);

    // Capture focus origin when trap activates.
    useEffect(() => {
        if (active) {
            previousFocusRef.current = document.activeElement;

            // Move focus into the trap on next tick (after paint).
            const id = requestAnimationFrame(() => {
                const container = containerRef.current;
                if (!container) return;
                const first = container.querySelectorAll<HTMLElement>(FOCUSABLE)[0];
                first?.focus();
            });
            return () => cancelAnimationFrame(id);
        } else {
            // Restore focus when trap deactivates.
            const returnTarget =
                returnFocusRef?.current ??
                (previousFocusRef.current instanceof HTMLElement ? previousFocusRef.current : null);
            returnTarget?.focus();
        }
    }, [active, returnFocusRef]);

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent<HTMLDivElement>) => {
            if (!active) return;

            if (e.key === 'Escape') {
                e.stopPropagation();
                onEscape?.();
                return;
            }

            if (e.key !== 'Tab') return;

            const container = containerRef.current;
            if (!container) return;

            const focusable = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE));
            if (focusable.length === 0) return;

            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            const activeEl = document.activeElement;

            if (e.shiftKey) {
                // Shift+Tab: wrap from first → last
                if (activeEl === first) {
                    e.preventDefault();
                    last.focus();
                }
            } else {
                // Tab: wrap from last → first
                if (activeEl === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        },
        [active, onEscape]
    );

    return (
        // The wrapper div is invisible layout-wise (contents = children).
        <div ref={containerRef} onKeyDown={handleKeyDown} style={{ display: 'contents' }}>
            {children}
        </div>
    );
}
