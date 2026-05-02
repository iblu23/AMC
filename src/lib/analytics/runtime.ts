type InteractionScheduleOptions = {
    fallbackMs?: number;
    requireInteraction?: boolean;
    events?: Array<keyof WindowEventMap>;
};

declare global {
    interface Window {
        __amcPartytownExperiment?: boolean;
    }
}

function _isPartytownWorkerExperimentEnabled(): boolean {
    if (typeof window === 'undefined') {
        return false;
    }

    return window.__amcPartytownExperiment === true;
}

export function scheduleIdleTask(task: () => void, timeout = 1500): () => void {
    if (typeof window === 'undefined') {
        return () => {};
    }

    if ('requestIdleCallback' in window) {
        const idleWindow = window as Window & {
            requestIdleCallback: (cb: () => void, options?: { timeout: number }) => number;
            cancelIdleCallback?: (id: number) => void;
        };

        const idleId = idleWindow.requestIdleCallback(task, { timeout });
        return () => idleWindow.cancelIdleCallback?.(idleId);
    }

    const timeoutId = globalThis.setTimeout(task, Math.min(timeout, 1200));
    return () => globalThis.clearTimeout(timeoutId);
}

export function scheduleOnFirstInteraction(
    task: () => void,
    options: InteractionScheduleOptions = {}
): () => void {
    if (typeof window === 'undefined') {
        return () => {};
    }

    const {
        fallbackMs = 2500,
        requireInteraction = false,
        events = ['pointerdown', 'keydown', 'touchstart', 'scroll'],
    } = options;

    let fired = false;
    const trigger = () => {
        if (fired) return;
        fired = true;
        task();
        cleanup();
    };

    for (const eventName of events) {
        window.addEventListener(eventName, trigger, { passive: true, once: true });
    }

    const fallbackId = requireInteraction
        ? null
        : globalThis.setTimeout(trigger, Math.max(0, fallbackMs));

    const cleanup = () => {
        if (fallbackId !== null) {
            globalThis.clearTimeout(fallbackId);
        }
        for (const eventName of events) {
            window.removeEventListener(eventName, trigger);
        }
    };

    return cleanup;
}

export function waitForFirstContentfulPaint(): Promise<void> {
    if (typeof window === 'undefined') {
        return Promise.resolve();
    }

    if (typeof performance !== 'undefined') {
        const existing = performance.getEntriesByName('first-contentful-paint');
        if (existing.length > 0) {
            return Promise.resolve();
        }
    }

    return new Promise((resolve) => {
        let settled = false;
        let loadFallbackId: ReturnType<typeof globalThis.setTimeout> | null = null;
        let observer: PerformanceObserver | null = null;

        const finish = () => {
            if (settled) return;
            settled = true;
            if (observer) {
                observer.disconnect();
            }
            if (loadFallbackId !== null) {
                globalThis.clearTimeout(loadFallbackId);
            }
            window.removeEventListener('load', finish);
            resolve();
        };

        const setupObserver = () => {
            if (typeof PerformanceObserver === 'undefined') {
                return false;
            }

            try {
                observer = new PerformanceObserver((entryList) => {
                    const painted = entryList
                        .getEntries()
                        .some((entry) => entry.name === 'first-contentful-paint');
                    if (painted) {
                        finish();
                    }
                });
            } catch (e) {
                console.warn('[Perf] PerformanceObserver not supported:', e);
                return false;
            }

            return true;
        };

        const observerStarted = setupObserver();
        if (!observerStarted) {
            if (document.readyState === 'complete') {
                finish();
                return;
            }
            window.addEventListener('load', finish, { once: true });
            return;
        }

        // Safety fallback: if paint observer misses buffered entries, wait for full load.
        window.addEventListener('load', finish, { once: true });
        loadFallbackId = globalThis.setTimeout(finish, 10000);
    });
}

export function waitForRouteSettled(settleDelayMs = 180): Promise<void> {
    if (typeof window === 'undefined') {
        return Promise.resolve();
    }

    return new Promise((resolve) => {
        const settle = () => {
            globalThis.setTimeout(resolve, Math.max(80, settleDelayMs));
        };

        const firstFrame = () => {
            window.requestAnimationFrame(() => {
                window.requestAnimationFrame(settle);
            });
        };

        if ('requestIdleCallback' in window) {
            const idleWindow = window as Window & {
                requestIdleCallback: (cb: () => void, options?: { timeout: number }) => number;
            };

            idleWindow.requestIdleCallback(firstFrame, { timeout: 1200 });
            return;
        }

        firstFrame();
    });
}
