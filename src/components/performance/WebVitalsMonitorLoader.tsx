'use client';

import dynamic from 'next/dynamic';

const WebVitalsMonitor = dynamic(
    () =>
        import('@/components/performance/WebVitalsMonitor').then((m) => ({
            default: m.WebVitalsMonitor,
        })),
    { ssr: false }
);

export function WebVitalsMonitorLoader() {
    return <WebVitalsMonitor />;
}
