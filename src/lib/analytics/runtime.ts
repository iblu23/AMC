type MixpanelInstance = {
    init: (token: string, config?: Record<string, unknown>) => void;
    track: (eventName: string, properties?: Record<string, unknown>) => void;
};

type PosthogInstance = {
    init: (apiKey: string, options?: Record<string, unknown>) => void;
    capture: (event: string, properties?: Record<string, unknown>) => void;
};

let posthogInitPromise: Promise<PosthogInstance | null> | null = null;
let mixpanelInitPromise: Promise<void> | null = null;

declare global {
    interface Window {
        hj?: (...args: unknown[]) => void;
        mixpanel?: MixpanelInstance;
    }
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

export function scheduleOnFirstInteraction(task: () => void, fallbackMs = 2500): () => void {
    if (typeof window === 'undefined') {
        return () => {};
    }

    let fired = false;
    const trigger = () => {
        if (fired) return;
        fired = true;
        task();
        cleanup();
    };

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart', 'scroll'];
    for (const eventName of events) {
        window.addEventListener(eventName, trigger, { passive: true, once: true });
    }

    const fallbackId = globalThis.setTimeout(trigger, fallbackMs);

    const cleanup = () => {
        globalThis.clearTimeout(fallbackId);
        for (const eventName of events) {
            window.removeEventListener(eventName, trigger);
        }
    };

    return cleanup;
}

export async function initPosthog(
    posthogKey: string,
    posthogHost?: string
): Promise<PosthogInstance | null> {
    if (posthogInitPromise) {
        return posthogInitPromise;
    }

    posthogInitPromise = (async () => {
        try {
            const posthogModule = await import('posthog-js');
            const posthog = posthogModule.default as unknown as PosthogInstance;
            posthog.init(posthogKey, {
                api_host: posthogHost || 'https://eu.i.posthog.com',
                capture_pageview: false,
            });
            return posthog;
        } catch {
            return null;
        }
    })();

    try {
        return await posthogInitPromise;
    } catch {
        posthogInitPromise = null;
        return null;
    }
}

export async function initMixpanel(token: string, apiHost?: string): Promise<void> {
    if (mixpanelInitPromise) {
        return mixpanelInitPromise;
    }

    mixpanelInitPromise = (async () => {
        try {
            const replayPercentRaw = Number(
                process.env.NEXT_PUBLIC_MIXPANEL_RECORD_SESSIONS_PERCENT ||
                    process.env.VITE_MIXPANEL_RECORD_SESSIONS_PERCENT ||
                    '0'
            );
            const replayPercent = Number.isFinite(replayPercentRaw)
                ? Math.max(0, Math.min(100, replayPercentRaw))
                : 0;

            const mixpanelModule = await import('mixpanel-browser');
            const mixpanel = mixpanelModule.default as unknown as MixpanelInstance;
            mixpanel.init(token, {
                autocapture: true,
                record_sessions_percent: replayPercent,
                api_host: apiHost || 'https://api-eu.mixpanel.com',
            });
            if (typeof window !== 'undefined') {
                window.mixpanel = mixpanel;
            }
        } catch {
            mixpanelInitPromise = null;
        }
    })();

    return mixpanelInitPromise;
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
    script.async = true;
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
    script.async = true;
    script.src = scriptSrc;
    script.setAttribute('data-contentsquare-src', scriptSrc);
    document.head.appendChild(script);
}
