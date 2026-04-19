type MixpanelInstance = {
    init: (token: string, config?: Record<string, unknown>) => void;
    track: (eventName: string, properties?: Record<string, unknown>) => void;
};

type PosthogInstance = {
    init: (apiKey: string, options?: Record<string, unknown>) => void;
    capture: (event: string, properties?: Record<string, unknown>) => void;
};

type InteractionScheduleOptions = {
    fallbackMs?: number;
    requireInteraction?: boolean;
    events?: Array<keyof WindowEventMap>;
};

type PosthogAdvancedOptions = {
    enableAutocapture?: boolean;
    enableSessionReplay?: boolean;
};

declare global {
    interface Window {
        hj?: (...args: unknown[]) => void;
        mixpanel?: MixpanelInstance;
        __amcPartytownExperiment?: boolean;
    }
}

function isPartytownWorkerExperimentEnabled(): boolean {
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
                observer.observe({ type: 'paint', buffered: true });
                return true;
            } catch {
                return false;
            }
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

export async function initPosthogSlim(
    posthogKey: string,
    posthogHost?: string,
    options: PosthogAdvancedOptions = {}
): Promise<PosthogInstance | null> {
    try {
        const posthogModule = await import('posthog-js/slim');
        const posthog = posthogModule.default as unknown as PosthogInstance;
        posthog.init(posthogKey, {
            api_host: posthogHost || 'https://eu.i.posthog.com',
            capture_pageview: false,
            autocapture: options.enableAutocapture ?? false,
            disable_session_recording: !(options.enableSessionReplay ?? false),
        });
        return posthog;
    } catch {
        return null;
    }
}

export async function loadPosthogAdvanced(
    posthogKey: string,
    posthogHost?: string,
    options: PosthogAdvancedOptions = {}
): Promise<PosthogInstance | null> {
    try {
        const posthogModule = await import('posthog-js');
        const posthog = posthogModule.default as unknown as PosthogInstance;
        posthog.init(posthogKey, {
            api_host: posthogHost || 'https://eu.i.posthog.com',
            capture_pageview: false,
            autocapture: options.enableAutocapture ?? false,
            disable_session_recording: !(options.enableSessionReplay ?? false),
        });
        return posthog;
    } catch {
        return null;
    }
}

export async function initMixpanel(token: string, apiHost?: string): Promise<void> {
    try {
        const mixpanelModule = await import('mixpanel-browser');
        const mixpanel = mixpanelModule.default as unknown as MixpanelInstance;
        mixpanel.init(token, {
            autocapture: true,
            record_sessions_percent: 100,
            api_host: apiHost || 'https://api-eu.mixpanel.com',
        });
        if (typeof window !== 'undefined') {
            window.mixpanel = mixpanel;
        }
    } catch {
        // no-op
    }
}

export function initHotjar(siteId: string, snippetVersion = '6'): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return;
    }

    if (window.hj) {
        return;
    }

    window.hj = function (...args: unknown[]) {
        const queueHolder = window.hj as ((...params: unknown[]) => void) & { q?: unknown[][] };
        queueHolder.q = queueHolder.q || [];
        queueHolder.q.push(args);
    };

    const script = document.createElement('script');
    if (isPartytownWorkerExperimentEnabled()) {
        script.type = 'text/partytown';
    }
    script.async = true;
    script.defer = true;
    script.src = `https://static.hotjar.com/c/hotjar-${siteId}.js?sv=${snippetVersion}`;
    script.setAttribute('data-hotjar', 'true');
    document.head.appendChild(script);
}

export function loadContentSquare(scriptSrc: string): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
        `script[data-contentsquare-src="${scriptSrc}"]`
    );
    if (existing) {
        return;
    }

    const script = document.createElement('script');
    if (isPartytownWorkerExperimentEnabled()) {
        script.type = 'text/partytown';
    }
    script.async = true;
    script.defer = true;
    script.src = scriptSrc;
    script.setAttribute('data-contentsquare-src', scriptSrc);
    document.head.appendChild(script);
}
