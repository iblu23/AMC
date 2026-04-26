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
    if (process.env.NEXT_PUBLIC_OBS_ENABLED !== '1') {
        return null;
    }

    return <WebVitalsMonitor />;
}
