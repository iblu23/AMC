'use client';

import dynamic from 'next/dynamic';
import { startTransition, useEffect, useRef, useState } from 'react';

type IdleCapableGlobal = typeof globalThis & {
    requestIdleCallback?: (callback: IdleRequestCallback, options?: IdleRequestOptions) => number;
    cancelIdleCallback?: (handle: number) => void;
};

type ApiTestimonial = {
    id: number;
    author: string;
    content: string;
    rating: number;
    procedure_name?: string;
    doctor_name?: string;
    review_date?: string | null;
    created_at: string;
};

const TestimonialsClientLazy = dynamic(() => import('@/components/TestimonialsClient'), {
    ssr: false,
    loading: () => (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="min-h-[180px] rounded-3xl bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 animate-pulse" />
            <div className="min-h-[180px] rounded-3xl bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 animate-pulse" />
        </div>
    ),
});

type DeferredTestimonialsClientProps = {
    initialTestimonials: ApiTestimonial[];
    initialTotalReviewCount: number | null;
};

export function DeferredTestimonialsClient({
    initialTestimonials,
    initialTotalReviewCount,
}: DeferredTestimonialsClientProps) {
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
                { timeout: 1500 }
            );
            return;
        }

        // Slight stagger keeps heavy section hydration from colliding.
        timeoutIdRef.current = globalThis.setTimeout(runReveal, 320);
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
                <TestimonialsClientLazy
                    initialTestimonials={initialTestimonials}
                    initialTotalReviewCount={initialTotalReviewCount}
                />
            ) : (
                <div
                    aria-label="Loading testimonials"
                    aria-busy="true"
                    className="grid grid-cols-1 md:grid-cols-2 gap-6 min-h-[220px]"
                >
                    <div className="min-h-[180px] rounded-3xl bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 animate-pulse" />
                    <div className="min-h-[180px] rounded-3xl bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 animate-pulse" />
                </div>
            )}
        </div>
    );
}
