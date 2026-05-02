'use client';

import dynamic from 'next/dynamic';
import { startTransition, useEffect, useRef, useState } from 'react';
import type { NewsArticlePublic } from '@/lib/newsContent';

type IdleCapableGlobal = typeof globalThis & {
    requestIdleCallback?: (callback: IdleRequestCallback, options?: IdleRequestOptions) => number;
    cancelIdleCallback?: (handle: number) => void;
};

function NewsPlaceholder() {
    return (
        <div
            aria-label="Loading news"
            aria-busy="true"
            className="min-h-[600px] sm:min-h-[660px] lg:min-h-[700px]"
        >
            <div className="mx-auto mb-12 max-w-[800px] rounded-[2rem] bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 p-8 sm:p-10 animate-pulse">
                <div className="mx-auto mb-5 h-4 w-32 rounded-full bg-primary/[0.08]" />
                <div className="mx-auto mb-4 h-8 w-2/3 rounded-full bg-primary/[0.08]" />
                <div className="mx-auto h-4 w-5/6 rounded-full bg-primary/[0.06]" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="min-h-[360px] rounded-3xl bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 animate-pulse" />
                <div className="min-h-[360px] rounded-3xl bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 animate-pulse" />
                <div className="hidden min-h-[360px] rounded-3xl bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 animate-pulse lg:block" />
            </div>
        </div>
    );
}

const NewsClientLazy = dynamic(() => import('@/components/NewsClient'), {
    ssr: false,
    loading: () => <NewsPlaceholder />,
});

type DeferredNewsClientProps = {
    initialArticles: NewsArticlePublic[];
};

export function DeferredNewsClient({ initialArticles }: DeferredNewsClientProps) {
    const [visible, setVisible] = useState(false);
    const hostRef = useRef<HTMLDivElement>(null);
    const idleIdRef = useRef<number | null>(null);
    const timeoutIdRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const revealWhenIdle = () => {
        if (visible) return;

        const runReveal = () => {
            startTransition(() => setVisible(true));
        };

        if (typeof window === 'undefined') {
            runReveal();
            return;
        }

        const idleGlobal = globalThis as IdleCapableGlobal;
        if (typeof idleGlobal.requestIdleCallback === 'function') {
            idleIdRef.current = idleGlobal.requestIdleCallback(
                () => runReveal(),
                { timeout: 1200 }
            );
            return;
        }

        timeoutIdRef.current = globalThis.setTimeout(runReveal, 220);
    };

    useEffect(() => {
        const node = hostRef.current;
        if (!node || typeof IntersectionObserver === 'undefined') {
            revealWhenIdle();
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    revealWhenIdle();
                    observer.disconnect();
                }
            },
            { rootMargin: '0px 0px 120px 0px', threshold: 0.01 }
        );

        observer.observe(node);
        return () => {
            observer.disconnect();
            const idleGlobal = globalThis as IdleCapableGlobal;
            if (idleIdRef.current !== null && typeof idleGlobal.cancelIdleCallback === 'function') {
                idleGlobal.cancelIdleCallback(idleIdRef.current);
            }
            if (timeoutIdRef.current !== null) {
                globalThis.clearTimeout(timeoutIdRef.current);
            }
        };
    }, [visible]);

    return (
        <div ref={hostRef}>
            {visible ? (
                <NewsClientLazy initialArticles={initialArticles} />
            ) : (
                <NewsPlaceholder />
            )}
        </div>
    );
}
