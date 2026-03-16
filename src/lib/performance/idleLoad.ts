/**
 * Utility for deferring non-critical module loading to idle periods.
 *
 * Uses `requestIdleCallback` when available, with a timeout fallback.
 * Designed for below-the-fold components, analytics, and secondary interactions.
 */

type IdleCallback = (deadline: { didTimeout: boolean; timeRemaining: () => number }) => void;

interface IdleLoadOptions {
    /** Maximum wait time (ms) before forcing load. Default: 3000 */
    timeout?: number;
}

/**
 * Schedule a callback to run during the browser's idle period.
 * Falls back to `setTimeout` when `requestIdleCallback` is unavailable.
 *
 * @returns A cleanup function to cancel the scheduled callback.
 */
export function scheduleIdleCallback(
    callback: IdleCallback,
    options: IdleLoadOptions = {}
): () => void {
    const { timeout = 3000 } = options;

    if (typeof window === 'undefined') return () => {};

    if ('requestIdleCallback' in window) {
        const win = window as Window & {
            requestIdleCallback: (cb: IdleCallback, opts?: { timeout: number }) => number;
            cancelIdleCallback: (id: number) => void;
        };

        const id = win.requestIdleCallback(callback, { timeout });
        return () => win.cancelIdleCallback(id);
    }

    const id = globalThis.setTimeout(
        () => callback({ didTimeout: true, timeRemaining: () => 0 }),
        Math.min(timeout, 1500)
    );
    return () => globalThis.clearTimeout(id);
}

/**
 * Dynamically import a module during idle time.
 * Returns a promise that resolves with the module once loaded.
 */
export function idleImport<T>(
    importFn: () => Promise<T>,
    options: IdleLoadOptions = {}
): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        const cancel = scheduleIdleCallback(() => {
            importFn().then(resolve, reject);
        }, options);

        // Ensure cleanup on rejection
        void cancel;
    });
}

/**
 * Preload a chunk by initiating the import during idle time,
 * without waiting for it to complete. Returns cancel function.
 */
export function prefetchModule(
    importFn: () => Promise<unknown>,
    options?: IdleLoadOptions
): () => void {
    return scheduleIdleCallback(() => {
        void importFn();
    }, options);
}
