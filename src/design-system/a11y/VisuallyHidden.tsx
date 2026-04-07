/**
 * @file src/design-system/a11y/VisuallyHidden.tsx
 * @description Hides content from sighted users while remaining accessible
 * to screen readers and other assistive technologies.
 *
 * Use instead of `display:none` or `visibility:hidden` when the content
 * is meaningful to AT users (e.g. form labels, icon button descriptions).
 *
 * @see https://www.w3.org/WAI/tutorials/forms/labels/#note-on-hiding-elements
 */

import React from 'react';

interface VisuallyHiddenProps {
    /** Content to expose to assistive technology only. */
    children: React.ReactNode;
    /** Render as a different tag. Must be a valid phrasing-content element. */
    as?: 'span' | 'p' | 'div' | 'label' | 'h2' | 'h3' | 'h4' | 'legend';
    /** Extra class names — applied after the sr-only class. */
    className?: string;
}

/**
 * @example
 * <button>
 *   <SearchIcon aria-hidden="true" />
 *   <VisuallyHidden>Search procedures</VisuallyHidden>
 * </button>
 */
export function VisuallyHidden({ children, as: Tag = 'span', className }: VisuallyHiddenProps) {
    return (
        // Tailwind's `sr-only` implements the canonical visually-hidden CSS technique.
        <Tag className={['sr-only', className].filter(Boolean).join(' ')}>{children}</Tag>
    );
}
