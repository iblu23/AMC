export type LongTaskSummary = {
    count: number;
    totalDurationMs: number;
    maxDurationMs: number;
};

type LongTaskObserverOptions = {
    flushIntervalMs?: number;
    onFlush: (summary: LongTaskSummary) => void;
};

export function startLongTaskObserver(options: LongTaskObserverOptions): () => void {
    if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') {
        return () => {};
    }

    const supportedEntryTypes = PerformanceObserver.supportedEntryTypes;
    if (!supportedEntryTypes?.includes('longtask')) {
        return () => {};
    }

    const flushIntervalMs = options.flushIntervalMs ?? 15000;
    let summary: LongTaskSummary = {
        count: 0,
        totalDurationMs: 0,
        maxDurationMs: 0,
    };

    const flush = () => {
        if (!summary.count) return;
        options.onFlush(summary);
        summary = {
            count: 0,
            totalDurationMs: 0,
            maxDurationMs: 0,
        };
    };

    const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        for (const entry of entries) {
            summary.count += 1;
            summary.totalDurationMs += entry.duration;
            if (entry.duration > summary.maxDurationMs) {
                summary.maxDurationMs = entry.duration;
            }
        }
    });

    observer.observe({ entryTypes: ['longtask'] });

    const intervalId = globalThis.setInterval(flush, flushIntervalMs);

    const onPageHide = () => flush();
    const onVisibility = () => {
        if (document.visibilityState === 'hidden') {
            flush();
        }
    };

    window.addEventListener('pagehide', onPageHide, { passive: true });
    document.addEventListener('visibilitychange', onVisibility, { passive: true });

    return () => {
        flush();
        observer.disconnect();
        globalThis.clearInterval(intervalId);
        window.removeEventListener('pagehide', onPageHide);
        document.removeEventListener('visibilitychange', onVisibility);
    };
}
