/**
 * @file src/design-system/a11y/LiveRegion.tsx
 * @description ARIA live region for screen-reader announcements.
 * Renders a visually-hidden container watched by AT.
 *
 * Use for:
 *  - Form submission success/error messages
 *  - Dynamic content updates (e.g. price calculator results)
 *  - Countdown timers, progress indicators
 *
 * @see https://www.w3.org/TR/wai-aria-1.2/#live_region_roles
 */

'use client';

import React, { useEffect, useRef } from 'react';

interface LiveRegionProps {
    /**
     * The announcement string. Screen readers announce on change.
     * Pass an empty string to clear the region without announcing.
     */
    message: string;
    /**
     * `aria-live` politeness:
     * - `polite`   — announces after current speech finishes. Use for most updates.
     * - `assertive` — interrupts current speech. Use for errors and urgent alerts only.
     */
    politeness?: 'polite' | 'assertive';
    /**
     * `aria-atomic="true"` forces the full region text to be announced on each change,
     * even if only part of it changes (recommended for short announcements).
     */
    atomic?: boolean;
}

/**
 * @example
 * const [msg, setMsg] = useState('');
 * <form onSubmit={() => setMsg(t('form.submitted'))}>...</form>
 * <LiveRegion message={msg} />
 */
export function LiveRegion({ message, politeness = 'polite', atomic = true }: LiveRegionProps) {
    const containerRef = useRef<HTMLSpanElement>(null);

    // Clear and re-inject the text on each change so AT always fires.
    // The brief empty → text cycle is required for some AT implementations.
    useEffect(() => {
        const node = containerRef.current;
        if (!node) return;
        node.textContent = '';
        const t = setTimeout(() => {
            node.textContent = message;
        }, 50);
        return () => clearTimeout(t);
    }, [message]);

    return (
        <span
            ref={containerRef}
            role={politeness === 'assertive' ? 'alert' : 'status'}
            aria-live={politeness}
            aria-atomic={atomic}
            // Visually hidden but readable by AT (same technique as sr-only)
            className="absolute h-px w-px overflow-hidden whitespace-nowrap border-0 p-0"
            style={{ clip: 'rect(0,0,0,0)' }}
        />
    );
}
