/**
 * Adaptive Asset Intelligence — Execution-Based Loading (§10.1)
 *
 * Goes beyond bundle size to consider execution cost. Defers module
 * loading until after the first user interaction or idle period,
 * preventing expensive script evaluation from blocking the main thread
 * during initial page load.
 *
 * @see BROWSER_PERFORMANCE_STRATEGY.md §10
 */

import { scheduleIdleCallback } from './idleLoad';

// ---------------------------------------------------------------------------
//  Types
// ---------------------------------------------------------------------------

interface LoadOptions {
    /** Maximum wait time (ms) before forcing load. Default: 5000 */
    timeout?: number;
    /** Optional label for debugging / telemetry */
    label?: string;
}

// ---------------------------------------------------------------------------
//  Internal state
// ---------------------------------------------------------------------------

/** Tracks whether any user interaction has occurred */
let interactionOccurred = false;
/** Pending loaders waiting for first interaction */
const pendingInteractionLoaders: Array<() => void> = [];
/** Whether listeners are already bound */
let listenersBound = false;

function onFirstInteraction(): void {
    interactionOccurred = true;
    unbindInteractionListeners();
    // Flush all pending loaders
    const loaders = pendingInteractionLoaders.splice(0);
    for (const loader of loaders) {
        loader();
    }
}

function bindInteractionListeners(): void {
    if (listenersBound || typeof window === 'undefined') return;
    listenersBound = true;

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    for (const event of events) {
        window.addEventListener(event, onFirstInteraction, { once: true, passive: true });
    }
}

function unbindInteractionListeners(): void {
    if (!listenersBound || typeof window === 'undefined') return;
    listenersBound = false;

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    for (const event of events) {
        window.removeEventListener(event, onFirstInteraction);
    }
}

// ---------------------------------------------------------------------------
//  Public API
// ---------------------------------------------------------------------------

/**
 * Dynamically import a module only after the user's first interaction.
 * This avoids executing expensive JS during the critical load path.
 *
 * If an interaction has already occurred, the import runs immediately.
 * A timeout ensures the module eventually loads even without interaction.
 *
 * @example
 * ```ts
 * const ChartLib = await loadAfterInteraction(
 *   () => import('chart.js'),
 *   { timeout: 8000, label: 'chart.js' }
 * );
 * ```
 */
export function loadAfterInteraction<T>(
    importFn: () => Promise<T>,
    options: LoadOptions = {}
): Promise<T> {
    const { timeout = 5000 } = options;

    if (typeof window === 'undefined') {
        return importFn();
    }

    if (interactionOccurred) {
        return importFn();
    }

    bindInteractionListeners();

    return new Promise<T>((resolve, reject) => {
        let settled = false;

        const doLoad = () => {
            if (settled) return;
            settled = true;
            importFn().then(resolve, reject);
        };

        pendingInteractionLoaders.push(doLoad);

        // Safety timeout — always load eventually
        const timerId = setTimeout(() => {
            doLoad();
        }, timeout);

        // Clean up timer if interaction fires first
        const originalDoLoad = doLoad;
        const wrappedIdx = pendingInteractionLoaders.indexOf(originalDoLoad);
        if (wrappedIdx !== -1) {
            pendingInteractionLoaders[wrappedIdx] = () => {
                clearTimeout(timerId);
                originalDoLoad();
            };
        }
    });
}

/**
 * Dynamically import a module during the browser's idle period.
 * Wrapper around `idleImport` with a consistent API and optional label.
 *
 * @example
 * ```ts
 * const Analytics = await loadOnIdle(
 *   () => import('./analytics'),
 *   { timeout: 4000, label: 'analytics' }
 * );
 * ```
 */
export function loadOnIdle<T>(importFn: () => Promise<T>, options: LoadOptions = {}): Promise<T> {
    const { timeout = 3000 } = options;

    if (typeof window === 'undefined') {
        return importFn();
    }

    return new Promise<T>((resolve, reject) => {
        scheduleIdleCallback(
            () => {
                importFn().then(resolve, reject);
            },
            { timeout }
        );
    });
}

/**
 * Reset internal state. Useful for tests.
 */
export function resetAdaptiveAssetLoader(): void {
    interactionOccurred = false;
    pendingInteractionLoaders.length = 0;
    unbindInteractionListeners();
}
