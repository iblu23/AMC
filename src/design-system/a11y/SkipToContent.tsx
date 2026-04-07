/**
 * @file src/design-system/a11y/SkipToContent.tsx
 * @description Visually-hidden skip link that becomes visible on focus.
 * Renders before all other interactive content so keyboard users can
 * jump directly to the main landmark.
 *
 * WCAG 2.4.1 (Bypass Blocks) — Level A requirement.
 */

import React from 'react';

interface SkipToContentProps {
    /** Target element's ID (without the #).  Default: "main-content" */
    targetId?: string;
    /** Link label (i18n string must be passed in — no hard-coded strings here). */
    label: string;
}

/**
 * Place at the very top of <body> before any nav or header.
 *
 * @example
 * <SkipToContent label={t('a11y.skipToContent')} targetId="main-content" />
 * <header>…</header>
 * <main id="main-content">…</main>
 */
export function SkipToContent({ targetId = 'main-content', label }: SkipToContentProps) {
    return (
        <a
            href={`#${targetId}`}
            className={[
                // Visually hidden by default
                'absolute left-2 top-2 z-[9999]',
                '-translate-y-full opacity-0',
                // Visible on focus
                'focus:translate-y-0 focus:opacity-100',
                // Styling (uses AMC token colours)
                'rounded-md bg-[var(--brand-plum-deep)] px-4 py-2',
                'text-[var(--brand-champagne)] text-sm font-medium',
                'transition-[transform,opacity] duration-150 ease-out',
                'focus:outline-none focus:ring-2 focus:ring-[var(--brand-champagne)] focus:ring-offset-2',
            ].join(' ')}
        >
            {label}
        </a>
    );
}
