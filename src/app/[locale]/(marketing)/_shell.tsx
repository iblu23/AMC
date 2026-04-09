'use client';

import dynamic from 'next/dynamic';
import { Suspense, useEffect, useState } from 'react';

interface MarketingShellProps {
    year?: number;
}

const Footer = dynamic(() => import('@/components/Footer'), {
    ssr: false,
    loading: () => <div className="min-h-[200px]" aria-hidden="true" />,
});

const HeartbeatSeparator = dynamic(() => import('@/components/HeartbeatSeparator'), {
    ssr: false,
    loading: () => <div className="h-28" aria-hidden="true" />,
});

const ChatWidget = dynamic(() => import('@/components/ChatWidget'), {
    ssr: false,
    loading: () => null,
});

export default function MarketingShell({ year }: MarketingShellProps) {
    // Defer ChatWidget to idle time — it is never above the fold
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
            <Suspense fallback={<div className="h-28" aria-hidden="true" />}>
                <HeartbeatSeparator />
            </Suspense>
            <Suspense fallback={<div className="min-h-[200px]" aria-hidden="true" />}>
                <Footer year={year} />
            </Suspense>
            {showChat ? (
                <Suspense fallback={null}>
                    <ChatWidget />
                </Suspense>
            ) : null}
        </>
    );
}
