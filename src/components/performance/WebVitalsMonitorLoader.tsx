'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

const WebVitalsMonitor = dynamic(
    () =>
        import('@/components/performance/WebVitalsMonitor').then((m) => ({
            default: m.WebVitalsMonitor,
        })),
    { ssr: false }
);

type IdleWindow = Window & {
    requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
    cancelIdleCallback?: (handle: number) => void;
};

export function WebVitalsMonitorLoader() {
    const [shouldLoad, setShouldLoad] = useState(false);

    useEffect(() => {
        if (process.env.NEXT_PUBLIC_OBS_ENABLED !== '1') {
            return;
        }

        const win = window as IdleWindow;
        let idleId: number | undefined;
        let timerId: ReturnType<typeof window.setTimeout> | undefined;
        let loadListener: (() => void) | undefined;
        let cancelled = false;

        const reveal = () => {
            if (cancelled) return;
            setShouldLoad(true);
        };

        const scheduleIdle = () => {
            if (cancelled) return;
            if (typeof win.requestIdleCallback === 'function') {
                idleId = win.requestIdleCallback(reveal, { timeout: 10000 });
            } else {
                timerId = window.setTimeout(reveal, 5000);
            }
        };

        if (document.readyState === 'complete') {
            scheduleIdle();
        } else {
            loadListener = scheduleIdle;
            window.addEventListener('load', loadListener, { once: true });
        }

        return () => {
            cancelled = true;
            if (loadListener) window.removeEventListener('load', loadListener);
            if (typeof timerId !== 'undefined') window.clearTimeout(timerId);
            if (typeof idleId === 'number' && typeof win.cancelIdleCallback === 'function') {
                win.cancelIdleCallback(idleId);
            }
        };
    }, []);

    if (process.env.NEXT_PUBLIC_OBS_ENABLED !== '1') {
        return null;
    }

    return shouldLoad ? <WebVitalsMonitor /> : null;
}
