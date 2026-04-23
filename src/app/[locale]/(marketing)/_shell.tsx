'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import HeartbeatSeparator from '@/components/HeartbeatSeparator';

const MarketingShellDeferred = dynamic(() => import('./MarketingShellDeferred'), {
    ssr: false,
    loading: () => <div className="min-h-[200px]" aria-hidden="true" />,
});

interface MarketingShellProps {
    year?: number;
}

export default function MarketingShell({ year }: MarketingShellProps) {
    const [showChat, setShowChat] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        if ('requestIdleCallback' in window) {
            const win = window as Window & {
                requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
                cancelIdleCallback: (id: number) => void;
            };
            const id = win.requestIdleCallback(() => setShowChat(true), { timeout: 5000 });
            return () => win.cancelIdleCallback(id);
        }

        const id = globalThis.setTimeout(() => setShowChat(true), 3000);
        return () => globalThis.clearTimeout(id);
    }, []);

    return (
        <>
            <div className="mt-10" />
            <HeartbeatSeparator />
            <MarketingShellDeferred year={year} showChat={showChat} />
        </>
    );
}
