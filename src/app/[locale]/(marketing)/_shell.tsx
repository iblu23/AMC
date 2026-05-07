'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import HeartbeatSeparator from '@/components/HeartbeatSeparator';

const FooterDeferred = dynamic(() => import('@/components/Footer'), {
    ssr: false,
    loading: () => <div className="min-h-[200px]" aria-hidden="true" />,
});

const ChatWidgetDeferred = dynamic(() => import('@/components/ChatWidget'), {
    ssr: false,
    loading: () => null,
});

interface MarketingShellProps {
    year?: number;
}

export default function MarketingShell({ year }: MarketingShellProps) {
    const [showChat, setShowChat] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        // On touch-first devices, expose concierge immediately so it is visible
        // without waiting for a post-hydration interaction event.
        const shouldRevealImmediately =
            window.matchMedia('(max-width: 1024px)').matches ||
            window.matchMedia('(pointer: coarse)').matches;
        if (shouldRevealImmediately) {
            setShowChat(true);
            return;
        }

        let shown = false;
        let idleId: number | undefined;
        let timeoutId: ReturnType<typeof globalThis.setTimeout> | undefined;

        function revealChat() {
            if (shown) return;
            shown = true;
            setShowChat(true);
            cleanup();
        }

        function cleanup() {
            window.removeEventListener('pointerdown', revealChat);
            window.removeEventListener('keydown', revealChat);
            window.removeEventListener('focusin', revealChat);
            window.removeEventListener('scroll', revealChat);
            if (timeoutId) globalThis.clearTimeout(timeoutId);
            if (typeof idleId === 'number' && 'cancelIdleCallback' in window) {
                (
                    window as Window & {
                        cancelIdleCallback: (id: number) => void;
                    }
                ).cancelIdleCallback(idleId);
            }
        }

        window.addEventListener('pointerdown', revealChat, { once: true, passive: true });
        window.addEventListener('keydown', revealChat, { once: true });
        window.addEventListener('focusin', revealChat, { once: true });
        window.addEventListener('scroll', revealChat, { once: true, passive: true });

        if ('requestIdleCallback' in window) {
            const win = window as Window & {
                requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
                cancelIdleCallback: (id: number) => void;
            };
            idleId = win.requestIdleCallback(revealChat, { timeout: 30000 });
        } else {
            timeoutId = globalThis.setTimeout(revealChat, 30000);
        }

        return cleanup;
    }, []);

    return (
        <>
            <div className="mt-10" />
            <HeartbeatSeparator />
            <FooterDeferred year={year} />
            {showChat ? <ChatWidgetDeferred /> : null}
        </>
    );
}
