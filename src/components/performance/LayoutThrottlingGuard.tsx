'use client';

/**
 * Layout Throttling Guard — AMC 21-System Mesh
 *
 * Runtime monitoring for forced synchronous layout (layout thrashing).
 * Detects patterns that cause 265ms+ delays like those seen in chunk
 * 45963-ac689a30bd4c0d31.js on artmedicalcenter.com.
 *
 * This component installs a development-only proxy around common
 * layout-triggering DOM properties to detect and warn about
 * read-after-write patterns that force synchronous layout.
 *
 * @see System 10: Core Web Vitals Optimizer
 * @see System 11: UX Polish (performance debugging)
 */

import { useEffect, useRef } from 'react';

interface LayoutViolation {
    property: string;
    element: string;
    stack: string;
    timestamp: number;
    layoutTimeMs: number;
}

const LAYOUT_PROPERTIES = [
    'offsetWidth',
    'offsetHeight',
    'offsetTop',
    'offsetLeft',
    'clientWidth',
    'clientHeight',
    'clientTop',
    'clientLeft',
    'scrollWidth',
    'scrollHeight',
    'scrollTop',
    'scrollLeft',
    'getBoundingClientRect',
    'getComputedStyle',
] as const;

const WARNING_THRESHOLD_MS = 16; // One frame at 60fps
const CRITICAL_THRESHOLD_MS = 50; // Serious jank

function createLayoutProxy(
    onViolation: (violation: LayoutViolation) => void
): () => void {
    if (typeof window === 'undefined' || typeof Element === 'undefined') {
        return () => {};
    }

    const cleanups: Array<() => void> = [];
    const originalDescriptors: Map<string, PropertyDescriptor> = new Map();

    // Track last mutation timestamp to detect read-after-write
    let lastMutationTime = 0;
    let isMutating = false;

    // Hook into mutation observer to track writes
    const mutationObserver = new MutationObserver(() => {
        lastMutationTime = performance.now();
        isMutating = true;

        // Reset mutation flag after current execution
        queueMicrotask(() => {
            isMutating = false;
        });
    });

    mutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        characterData: true,
    });

    // Create proxy for Element.prototype
    LAYOUT_PROPERTIES.forEach((prop) => {
        const prototype = prop === 'getBoundingClientRect' || prop === 'getComputedStyle'
            ? Element.prototype
            : HTMLElement.prototype;

        const originalDescriptor = Object.getOwnPropertyDescriptor(prototype, prop);

        if (!originalDescriptor) return;

        originalDescriptors.set(prop, originalDescriptor);

        const proxyDescriptor: PropertyDescriptor = {
            ...originalDescriptor,
            get() {
                const startTime = performance.now();
                const value = originalDescriptor.get?.call(this);
                const endTime = performance.now();
                const layoutTimeMs = endTime - startTime;

                // Check if this read happened shortly after a mutation (thrashing pattern)
                const timeSinceMutation = startTime - lastMutationTime;
                const isReadAfterWrite = timeSinceMutation < 1 && isMutating;

                if (layoutTimeMs > WARNING_THRESHOLD_MS || isReadAfterWrite) {
                    const element = this instanceof Element
                        ? this.tagName + (this.id ? `#${this.id}` : '')
                        : 'unknown';

                    const stack = new Error().stack || '';
                    const relevantStack = stack
                        .split('\n')
                        .slice(2, 8)
                        .join('\n');

                    onViolation({
                        property: prop,
                        element,
                        stack: relevantStack,
                        timestamp: startTime,
                        layoutTimeMs,
                    });
                }

                return value;
            },
        };

        Object.defineProperty(prototype, prop, proxyDescriptor);

        cleanups.push(() => {
            const original = originalDescriptors.get(prop);
            if (original) {
                Object.defineProperty(prototype, prop, original);
            }
        });
    });

    return () => {
        mutationObserver.disconnect();
        cleanups.forEach((cleanup) => cleanup());
    };
}

function formatViolation(violation: LayoutViolation): string {
    const severity = violation.layoutTimeMs > CRITICAL_THRESHOLD_MS ? '🔴 CRITICAL' : '🟡 WARNING';
    return [
        `[LayoutThrottlingGuard] ${severity}`,
        `Property: ${violation.property}`,
        `Element: ${violation.element}`,
        `Layout Time: ${violation.layoutTimeMs.toFixed(2)}ms`,
        'Stack:',
        violation.stack,
        '',
    ].join('\n');
}

interface LayoutThrottlingGuardProps {
    /** Enable only in development (default: true) */
    devOnly?: boolean;
    /** Custom violation handler */
    onViolation?: (violation: LayoutViolation) => void;
    /** Log to console (default: true in dev) */
    logToConsole?: boolean;
    /** Send to analytics endpoint */
    analyticsEndpoint?: string;
}

export function LayoutThrottlingGuard({
    devOnly = true,
    onViolation,
    logToConsole = process.env.NODE_ENV === 'development',
    analyticsEndpoint,
}: LayoutThrottlingGuardProps) {
    const violationsRef = useRef<LayoutViolation[]>([]);

    useEffect(() => {
        if (devOnly && process.env.NODE_ENV !== 'development') {
            return;
        }

        // Only run in browser
        if (typeof window === 'undefined') {
            return;
        }

        // Avoid double-installation in React StrictMode
        if ((window as Window & { __layoutGuardInstalled?: boolean }).__layoutGuardInstalled) {
            return;
        }
        (window as Window & { __layoutGuardInstalled?: boolean }).__layoutGuardInstalled = true;

        const cleanup = createLayoutProxy((violation) => {
            violationsRef.current.push(violation);

            if (logToConsole) {
                // eslint-disable-next-line no-console
                console.warn(formatViolation(violation));
            }

            if (onViolation) {
                onViolation(violation);
            }

            if (analyticsEndpoint && violation.layoutTimeMs > CRITICAL_THRESHOLD_MS) {
                // Send critical violations to analytics
                fetch(analyticsEndpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        type: 'layout_thrashing',
                        property: violation.property,
                        layoutTimeMs: violation.layoutTimeMs,
                        timestamp: violation.timestamp,
                        page: window.location.pathname,
                    }),
                    keepalive: true,
                }).catch(() => {
                    // Silently fail - analytics should not break app
                });
            }
        });

        return () => {
            cleanup();
            (window as Window & { __layoutGuardInstalled?: boolean }).__layoutGuardInstalled = false;
        };
    }, [devOnly, logToConsole, onViolation, analyticsEndpoint]);

    return null;
}

/**
 * Hook to access layout violation data for debugging UI
 */
export function useLayoutViolations(): LayoutViolation[] {
    const violationsRef = useRef<LayoutViolation[]>([]);
    return violationsRef.current;
}
