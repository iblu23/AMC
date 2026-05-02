'use client';

import dynamic from 'next/dynamic';

const CSSLoadingStrategy = dynamic(
    () =>
        import('@/components/performance/DeferredStylesBundle').then((module) => ({
            default: module.CSSLoadingStrategy,
        })),
    { ssr: false }
);

const CriticalJavaScriptDetector = dynamic(
    () =>
        import('@/components/performance/JavaScriptOrchestrator').then((module) => ({
            default: module.CriticalJavaScriptDetector,
        })),
    { ssr: false }
);

const PerformanceBudgetMonitor = dynamic(
    () =>
        import('@/components/performance/WebVitalsTracker').then((module) => ({
            default: module.PerformanceBudgetMonitor,
        })),
    { ssr: false }
);

const PerformanceToggle = dynamic(
    () =>
        import('@/components/performance/PerformanceDashboard').then((module) => ({
            default: module.PerformanceToggle,
        })),
    { ssr: false }
);

const ServiceWorkerManager = dynamic(
    () =>
        import('@/components/performance/ServiceWorkerManager').then((module) => ({
            default: module.ServiceWorkerManager,
        })),
    { ssr: false }
);

const CacheWarmer = dynamic(
    () =>
        import('@/components/performance/ServiceWorkerManager').then((module) => ({
            default: module.CacheWarmer,
        })),
    { ssr: false }
);

const NetworkStatusMonitor = dynamic(
    () =>
        import('@/components/performance/ServiceWorkerManager').then((module) => ({
            default: module.NetworkStatusMonitor,
        })),
    { ssr: false }
);

const ENABLE_DEV_DIAGNOSTICS =
    process.env.NODE_ENV === 'development' ||
    process.env.NEXT_PUBLIC_ENABLE_PERF_MONITORING === 'true';

const ENABLE_SERVICE_WORKER_RUNTIME =
    process.env.NEXT_PUBLIC_ENABLE_SERVICE_WORKER_RUNTIME === 'true';

const ENABLE_CACHE_WARMING = process.env.NEXT_PUBLIC_ENABLE_CACHE_WARMING === 'true';

/**
 * Root-level performance helpers are opt-in so diagnostics and cache warming do
 * not compete with first-load rendering on marketing pages.
 */
export function GlobalPerformanceRuntime() {
    return (
        <>
            {ENABLE_DEV_DIAGNOSTICS ? (
                <>
                    <CSSLoadingStrategy />
                    <CriticalJavaScriptDetector />
                    <PerformanceBudgetMonitor />
                    <PerformanceToggle />
                </>
            ) : null}
            {ENABLE_SERVICE_WORKER_RUNTIME ? (
                <>
                    <ServiceWorkerManager />
                    <NetworkStatusMonitor />
                    {ENABLE_CACHE_WARMING ? <CacheWarmer /> : null}
                </>
            ) : null}
        </>
    );
}

export default GlobalPerformanceRuntime;
