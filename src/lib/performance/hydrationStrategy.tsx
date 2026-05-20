/**
 * Hydration Strategy Helpers (§10.2)
 *
 * Server-first rendering with selective client hydration.
 * - `ClientOnly` — renders children only after hydration (no SSR flash)
 * - `useHydrated` — lightweight hook for hydration state
 * - `HydrationBoundary` — defers hydration of heavy subtrees until idle/interaction
 *
 * @see BROWSER_PERFORMANCE_STRATEGY.md §10.2
 */

'use client';

import { type ReactNode, type FC, useState, useEffect, useRef, useSyncExternalStore } from 'react';

// ---------------------------------------------------------------------------
//  useHydrated — minimal hydration detection
// ---------------------------------------------------------------------------

const emptySubscribe = () => () => {};
const returnTrue = () => true;
const returnFalse = () => false;

/**
 * Returns `true` once the component has hydrated on the client.
 * Uses `useSyncExternalStore` for concurrent-safe hydration detection.
 */
export function useHydrated(): boolean {
    return useSyncExternalStore(emptySubscribe, returnTrue, returnFalse);
}

// ---------------------------------------------------------------------------
//  ClientOnly — render only after hydration
// ---------------------------------------------------------------------------

interface ClientOnlyProps {
    children: ReactNode;
    /** Fallback rendered on the server & during hydration. Default: null */
    fallback?: ReactNode;
}

/**
 * Renders `children` only on the client after hydration completes.
 * Shows `fallback` during SSR and initial hydration.
 *
 * Use for components that rely on browser APIs, window size, or
 * should not execute on the server at all.
 *
 * @example
 * ```tsx
 * <ClientOnly fallback={<Skeleton />}>
 *   <HeavyChart />
 * </ClientOnly>
 * ```
 */
export const ClientOnly: FC<ClientOnlyProps> = ({ children, fallback = null }) => {
    const hydrated = useHydrated();
    return hydrated ? <>{children}</> : <>{fallback}</>;
};

// ---------------------------------------------------------------------------
//  HydrationBoundary — defer hydration of heavy subtrees
// ---------------------------------------------------------------------------

type HydrationTrigger = 'idle' | 'interaction' | 'visible' | 'extreme-idle';

interface HydrationBoundaryProps {
    children: ReactNode;
    /** When to hydrate: idle (requestIdleCallback), interaction (first click/key),
     *  visible (IntersectionObserver), or extreme-idle (extreme deferral for heavy bundles). Default: 'idle' */
    trigger?: HydrationTrigger;
    /** Fallback shown before hydration. Default: null */
    fallback?: ReactNode;
    /** Timeout (ms) before force-hydrating regardless of trigger. Default: 5000 */
    timeout?: number;
}

/**
 * Defers rendering of heavy client subtrees until a trigger fires.
 * Prevents expensive component trees from executing during initial load.
 *
 * @example
 * ```tsx
 * <HydrationBoundary trigger="visible" fallback={<Skeleton />}>
 *   <Heavy3DViewer />
 * </HydrationBoundary>
 * ```
 */
export const HydrationBoundary: FC<HydrationBoundaryProps> = ({
    children,
    trigger = 'idle',
    fallback = null,
    timeout = 5000,
}) => {
    const [ready, setReady] = useState(false);
    const sentinelRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | undefined;

        const activate = () => {
            if (!cancelled) setReady(true);
        };

        // Safety timeout — always hydrate eventually
        const timerId = setTimeout(activate, timeout);

        if (trigger === 'idle') {
            if ('requestIdleCallback' in window) {
                const id = (
                    window as Window & {
                        requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
                        cancelIdleCallback: (id: number) => void;
                    }
                ).requestIdleCallback(activate, { timeout });
                cleanup = () =>
                    (
                        window as Window & { cancelIdleCallback: (id: number) => void }
                    ).cancelIdleCallback(id);
            } else {
                // Fallback: short setTimeout
                const id = setTimeout(activate, 200);
                cleanup = () => clearTimeout(id);
            }
        } else if (trigger === 'extreme-idle') {
            // Extreme deferral: wait for all critical resources to load
            const waitForExtremeIdle = () => {
                if ('requestIdleCallback' in window) {
                    const id = (
                        window as Window & {
                            requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
                            cancelIdleCallback: (id: number) => void;
                        }
                    ).requestIdleCallback(() => {
                        // Additional delay after first idle to ensure LCP completion
                        setTimeout(activate, 2000);
                    }, { timeout: timeout - 2000 });
                    cleanup = () =>
                        (
                            window as Window & { cancelIdleCallback: (id: number) => void }
                        ).cancelIdleCallback(id);
                } else {
                    // Long fallback timeout for extreme deferral
                    const id = setTimeout(activate, Math.max(3000, timeout - 2000));
                    cleanup = () => clearTimeout(id);
                }
            };
            
            // Wait for page load completion before starting extreme idle timer
            if (document.readyState === 'complete') {
                waitForExtremeIdle();
            } else {
                const onLoad = () => {
                    setTimeout(waitForExtremeIdle, 1000); // Extra second after load
                };
                window.addEventListener('load', onLoad, { once: true });
                cleanup = () => window.removeEventListener('load', onLoad);
            }
        } else if (trigger === 'interaction') {
            const events: Array<keyof WindowEventMap> = [
                'pointerdown',
                'keydown',
                'scroll',
                'touchstart',
            ];
            const handler = () => activate();
            for (const event of events) {
                window.addEventListener(event, handler, { once: true, passive: true });
            }
            cleanup = () => {
                for (const event of events) {
                    window.removeEventListener(event, handler);
                }
            };
        } else if (trigger === 'visible') {
            const el = sentinelRef.current;
            if (el && 'IntersectionObserver' in window) {
                const observer = new IntersectionObserver(
                    (entries) => {
                        if (entries.some((e) => e.isIntersecting)) {
                            activate();
                            observer.disconnect();
                        }
                    },
                    { rootMargin: '200px' }
                );
                observer.observe(el);
                cleanup = () => observer.disconnect();
            } else {
                // No IntersectionObserver or no element — hydrate immediately
                activate();
            }
        }

        return () => {
            cancelled = true;
            clearTimeout(timerId);
            cleanup?.();
        };
    }, [trigger, timeout]);

    if (ready) {
        return <>{children}</>;
    }

    return (
        <>
            {fallback}
            {trigger === 'visible' && (
                <div ref={sentinelRef} style={{ height: 1, width: 1, position: 'absolute' }} />
            )}
        </>
    );
};
