/**
 * Perception Orchestrator — perceivedPerformance.ts
 *
 * Controls how speed is *experienced* rather than just measured.
 *
 * A. Skeleton Timing Control — prevents flicker & stuck feeling
 * B. Intent-Based Preloading — predicts navigation from user signals
 * C. Instant Navigation Illusion — pre-renders shells for perceived instant nav
 */

import { prefetchModule, scheduleIdleCallback } from './idleLoad';

// ---------------------------------------------------------------------------
//  A. Skeleton Timing Control
// ---------------------------------------------------------------------------

interface SkeletonTimingConfig {
    /** Minimum time (ms) a skeleton stays visible — prevents flicker */
    minDuration: number;
    /** Maximum time (ms) before skeleton is force-hidden — prevents "stuck" */
    maxDuration: number;
}

const DEFAULT_SKELETON_TIMING: SkeletonTimingConfig = {
    minDuration: 400,
    maxDuration: 1200,
};

/**
 * Creates a skeleton timing controller that enforces min/max display duration.
 *
 * Usage:
 * ```ts
 * const skeleton = createSkeletonTimer();
 * skeleton.start();
 * // ... data loads ...
 * await skeleton.waitMinimum();
 * skeleton.hide(); // safe to hide — minimum met
 * ```
 */
export function createSkeletonTimer(config?: Partial<SkeletonTimingConfig>) {
    const { minDuration, maxDuration } = { ...DEFAULT_SKELETON_TIMING, ...config };

    let startTime = 0;
    let maxTimeoutId: ReturnType<typeof setTimeout> | null = null;
    let onForceHide: (() => void) | null = null;

    return {
        start(forceHideCallback?: () => void) {
            startTime = performance.now();
            onForceHide = forceHideCallback ?? null;

            if (onForceHide) {
                maxTimeoutId = setTimeout(() => {
                    onForceHide?.();
                }, maxDuration);
            }
        },

        /** Returns a promise that resolves once minDuration has elapsed */
        waitMinimum(): Promise<void> {
            const elapsed = performance.now() - startTime;
            const remaining = minDuration - elapsed;

            if (remaining <= 0) return Promise.resolve();
            return new Promise((resolve) => setTimeout(resolve, remaining));
        },

        /** Call when hiding — clears the max-duration safety timer */
        hide() {
            if (maxTimeoutId !== null) {
                clearTimeout(maxTimeoutId);
                maxTimeoutId = null;
            }
        },

        /** Cleanup — call on unmount */
        dispose() {
            if (maxTimeoutId !== null) {
                clearTimeout(maxTimeoutId);
                maxTimeoutId = null;
            }
            onForceHide = null;
        },
    };
}

// ---------------------------------------------------------------------------
//  B. Intent-Based Preloading
// ---------------------------------------------------------------------------

interface IntentPrediction {
    route: string;
    confidence: number;
}

type PreloadFn = (route: string) => void;

interface IntentPreloaderConfig {
    /** Minimum confidence (0-1) to trigger preload. Default: 0.6 */
    confidenceThreshold: number;
    /** Hover dwell time (ms) before considering intent. Default: 150 */
    dwellThreshold: number;
    /** Cooldown (ms) between preloads for the same route. Default: 5000 */
    cooldownMs: number;
}

const DEFAULT_INTENT_CONFIG: IntentPreloaderConfig = {
    confidenceThreshold: 0.6,
    dwellThreshold: 150,
    cooldownMs: 5000,
};

/**
 * Creates an intent-based preloading controller.
 *
 * Attaches listeners for mousemove, scroll, and pointer events on navigation
 * links. When confidence exceeds the threshold, triggers the provided preload
 * callback.
 */
export function createIntentPreloader(preload: PreloadFn, config?: Partial<IntentPreloaderConfig>) {
    if (typeof window === 'undefined') {
        return { attach: () => () => {}, predict: () => null };
    }

    const { confidenceThreshold, dwellThreshold, cooldownMs } = {
        ...DEFAULT_INTENT_CONFIG,
        ...config,
    };

    const recentPreloads = new Map<string, number>();

    let lastMouseX = 0;
    let lastMouseY = 0;
    let lastMouseTime = 0;
    let cursorVelocity = 0;

    let lastScrollY = 0;
    let lastScrollTime = 0;
    let scrollVelocity = 0;

    // Track currently hovered navigation link
    let hoveredRoute: string | null = null;
    let hoverStartTime = 0;

    function updateCursorVelocity(e: MouseEvent) {
        const now = performance.now();
        const dt = now - lastMouseTime;
        if (dt > 0) {
            const dx = e.clientX - lastMouseX;
            const dy = e.clientY - lastMouseY;
            cursorVelocity = Math.sqrt(dx * dx + dy * dy) / (dt / 1000);
        }
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        lastMouseTime = now;
    }

    function updateScrollVelocity() {
        const now = performance.now();
        const dt = now - lastScrollTime;
        if (dt > 0) {
            scrollVelocity = Math.abs(window.scrollY - lastScrollY) / (dt / 1000);
        }
        lastScrollY = window.scrollY;
        lastScrollTime = now;
    }

    function getHrefFromAnchor(el: Element): string | null {
        const anchor = el.closest('a[href]') as HTMLAnchorElement | null;
        if (!anchor) return null;

        try {
            const url = new URL(anchor.href, window.location.origin);
            // Only preload same-origin navigational links
            if (url.origin !== window.location.origin) return null;
            if (anchor.target === '_blank' || anchor.hasAttribute('download')) return null;
            return url.pathname;
        } catch {
            return null;
        }
    }

    function handlePointerEnter(e: PointerEvent) {
        if (!(e.target instanceof Element)) return;
        const route = getHrefFromAnchor(e.target);
        if (route && route !== window.location.pathname) {
            hoveredRoute = route;
            hoverStartTime = performance.now();
        }
    }

    function handlePointerLeave(e: PointerEvent) {
        if (!(e.target instanceof Element)) return;
        const route = getHrefFromAnchor(e.target);
        if (route === hoveredRoute) {
            hoveredRoute = null;
            hoverStartTime = 0;
        }
    }

    function predict(): IntentPrediction | null {
        if (!hoveredRoute) return null;

        const dwell = performance.now() - hoverStartTime;
        if (dwell < dwellThreshold) return null;

        // Confidence factors:
        // - Low cursor velocity → user is settling (weight: 0.3)
        // - Low scroll velocity → user stopped scrolling (weight: 0.2)
        // - Long dwell time → deliberate hover (weight: 0.5)
        const cursorScore = cursorVelocity < 200 ? 0.3 : cursorVelocity < 500 ? 0.15 : 0;
        const scrollScore = scrollVelocity < 100 ? 0.2 : 0;
        const dwellScore = Math.min(0.5, (dwell / 600) * 0.5);

        const confidence = cursorScore + scrollScore + dwellScore;

        if (confidence < confidenceThreshold) return null;

        return { route: hoveredRoute, confidence };
    }

    function tryPreload() {
        const prediction = predict();
        if (!prediction) return;

        const now = Date.now();
        const lastPreloaded = recentPreloads.get(prediction.route);
        if (lastPreloaded && now - lastPreloaded < cooldownMs) return;

        recentPreloads.set(prediction.route, now);
        preload(prediction.route);
    }

    let pollId: ReturnType<typeof setInterval> | null = null;

    /**
     * Attach event listeners. Returns a cleanup function.
     */
    function attach(): () => void {
        document.addEventListener('mousemove', updateCursorVelocity, { passive: true });
        window.addEventListener('scroll', updateScrollVelocity, { passive: true });
        document.addEventListener('pointerenter', handlePointerEnter, {
            capture: true,
            passive: true,
        });
        document.addEventListener('pointerleave', handlePointerLeave, {
            capture: true,
            passive: true,
        });

        // Poll for preload opportunities at low frequency
        pollId = setInterval(tryPreload, 200);

        return () => {
            document.removeEventListener('mousemove', updateCursorVelocity);
            window.removeEventListener('scroll', updateScrollVelocity);
            document.removeEventListener('pointerenter', handlePointerEnter, {
                capture: true,
            } as EventListenerOptions);
            document.removeEventListener('pointerleave', handlePointerLeave, {
                capture: true,
            } as EventListenerOptions);
            if (pollId !== null) {
                clearInterval(pollId);
                pollId = null;
            }
            recentPreloads.clear();
        };
    }

    return { attach, predict };
}

// ---------------------------------------------------------------------------
//  C. Instant Navigation Illusion
// ---------------------------------------------------------------------------

interface ShellEntry {
    route: string;
    prefetchCleanup: (() => void) | null;
    prerenderedAt: number;
}

interface NavigationIllusionConfig {
    /** Maximum number of route shells to keep pre-rendered. Default: 3 */
    maxShells: number;
    /** Time (ms) before a cached shell is considered stale. Default: 30000 */
    shellTTL: number;
}

const DEFAULT_ILLUSION_CONFIG: NavigationIllusionConfig = {
    maxShells: 3,
    shellTTL: 30_000,
};

/**
 * Pre-renders route shells during idle time so navigation appears instant.
 *
 * Works by:
 * 1. Prefetching route JS chunks via `prefetchModule`
 * 2. Maintaining a small LRU cache of ready routes
 * 3. Evicting stale entries automatically
 */
export function createNavigationIllusion(config?: Partial<NavigationIllusionConfig>) {
    if (typeof window === 'undefined') {
        return {
            preloadRoute: () => {},
            isReady: () => false,
            dispose: () => {},
        };
    }

    const { maxShells, shellTTL } = { ...DEFAULT_ILLUSION_CONFIG, ...config };
    const shells: ShellEntry[] = [];

    function evictStale() {
        const now = performance.now();
        for (let i = shells.length - 1; i >= 0; i--) {
            if (now - shells[i].prerenderedAt > shellTTL) {
                const removed = shells.splice(i, 1)[0];
                removed.prefetchCleanup?.();
            }
        }
    }

    function preloadRoute(route: string, importFn?: () => Promise<unknown>) {
        evictStale();

        // Don't duplicate
        if (shells.some((s) => s.route === route)) return;

        // Evict oldest if at capacity
        if (shells.length >= maxShells) {
            const evicted = shells.shift();
            evicted?.prefetchCleanup?.();
        }

        const prefetchCleanup = importFn ? prefetchModule(importFn) : null;

        // Also use native link prefetch for the route's HTML
        scheduleIdleCallback(() => {
            if (document.querySelector(`link[href="${route}"]`)) return;
            const link = document.createElement('link');
            link.rel = 'prefetch';
            link.href = route;
            link.as = 'document';
            document.head.appendChild(link);
        });

        shells.push({
            route,
            prefetchCleanup,
            prerenderedAt: performance.now(),
        });
    }

    function isReady(route: string): boolean {
        evictStale();
        return shells.some((s) => s.route === route);
    }

    function dispose() {
        for (const shell of shells) {
            shell.prefetchCleanup?.();
        }
        shells.length = 0;
    }

    return { preloadRoute, isReady, dispose };
}

// ---------------------------------------------------------------------------
//  Unified Perception Orchestrator
// ---------------------------------------------------------------------------

export interface PerceptionOrchestratorConfig {
    skeleton?: Partial<SkeletonTimingConfig>;
    intent?: Partial<IntentPreloaderConfig>;
    illusion?: Partial<NavigationIllusionConfig>;
}

/**
 * Composes skeleton timing, intent preloading, and navigation illusion
 * into a single orchestrator.
 *
 * Usage:
 * ```ts
 * const orchestrator = createPerceptionOrchestrator();
 * const cleanup = orchestrator.start();
 * // ... on unmount:
 * cleanup();
 * ```
 */
export function createPerceptionOrchestrator(config?: PerceptionOrchestratorConfig) {
    const illusion = createNavigationIllusion(config?.illusion);

    const intent = createIntentPreloader((route) => illusion.preloadRoute(route), config?.intent);

    function start(): () => void {
        if (typeof window === 'undefined') return () => {};
        const detach = intent.attach();

        return () => {
            detach();
            illusion.dispose();
        };
    }

    return {
        /** Attach all listeners and begin orchestration */
        start,
        /** Create a skeleton timer for a specific loading boundary */
        createSkeletonTimer: (overrides?: Partial<SkeletonTimingConfig>) =>
            createSkeletonTimer({ ...config?.skeleton, ...overrides }),
        /** Manually preload a route (e.g. from app-level logic) */
        preloadRoute: illusion.preloadRoute,
        /** Check if a route shell is pre-rendered */
        isRouteReady: illusion.isReady,
        /** Get current navigation intent prediction */
        predict: intent.predict,
    };
}
