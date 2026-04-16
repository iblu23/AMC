import { reportEvent } from '@/lib/observability';

export function startPriceListCriticalPathAnalysis(): () => void {
    if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') {
        return () => {};
    }

    const trackedResources: Array<{ name: string; initiatorType: string; duration: number }> = [];

    const resourceObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
            if (entry.entryType !== 'resource') {
                continue;
            }

            const resource = entry as PerformanceResourceTiming;
            if (
                resource.name.includes('/cennik') ||
                resource.name.includes('/api/procedures/price-list') ||
                resource.name.includes('/_next/static')
            ) {
                trackedResources.push({
                    name: resource.name,
                    initiatorType: resource.initiatorType,
                    duration: Math.round(resource.duration),
                });
            }
        }
    });

    try {
        resourceObserver.observe({ type: 'resource', buffered: true });
    } catch {
        return () => {};
    }

    const flush = () => {
        const longResources = trackedResources.filter((entry) => entry.duration > 300);
        reportEvent('price_list_critical_path', {
            resourceCount: trackedResources.length,
            longResourceCount: longResources.length,
            longestResourceMs: trackedResources.reduce(
                (max, item) => Math.max(max, item.duration),
                0
            ),
        });
    };

    window.addEventListener('pagehide', flush, { once: true });

    return () => {
        resourceObserver.disconnect();
        window.removeEventListener('pagehide', flush);
    };
}

export default startPriceListCriticalPathAnalysis;
