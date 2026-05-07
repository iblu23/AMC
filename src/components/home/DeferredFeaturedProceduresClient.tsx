'use client';

import dynamic from 'next/dynamic';
import { startTransition, useEffect, useRef, useState } from 'react';
import type { FeaturedProcedurePublic } from './FeaturedProceduresCarousel';

type IdleCapableGlobal = typeof globalThis & {
    requestIdleCallback?: (callback: IdleRequestCallback, options?: IdleRequestOptions) => number;
    cancelIdleCallback?: (handle: number) => void;
};

function CarouselPlaceholder() {
    return (
        <div
            aria-label="Loading featured procedures"
            aria-busy="true"
            className="relative mt-2 mb-14 sm:mb-16"
        >
            <div className="flex gap-5 sm:gap-6 lg:gap-7 overflow-hidden pb-6 px-1 sm:px-2">
                <div className="snap-center shrink-0 w-[88%] sm:w-[58%] md:w-[44%] lg:w-[32%] xl:w-[24%] aspect-[16/19] rounded-[1.75rem] bg-gradient-to-br from-white/55 via-white/35 to-white/45 border border-white/30 animate-pulse" />
                <div className="snap-center shrink-0 w-[88%] sm:w-[58%] md:w-[44%] lg:w-[32%] xl:w-[24%] aspect-[16/19] rounded-[1.75rem] bg-gradient-to-br from-white/55 via-white/35 to-white/45 border border-white/30 animate-pulse" />
                <div className="hidden md:block snap-center shrink-0 w-[44%] lg:w-[32%] xl:w-[24%] aspect-[16/19] rounded-[1.75rem] bg-gradient-to-br from-white/55 via-white/35 to-white/45 border border-white/30 animate-pulse" />
                <div className="hidden lg:block snap-center shrink-0 w-[32%] xl:w-[24%] aspect-[16/19] rounded-[1.75rem] bg-gradient-to-br from-white/55 via-white/35 to-white/45 border border-white/30 animate-pulse" />
            </div>
        </div>
    );
}

const FeaturedProceduresCarouselLazy = dynamic(
    () =>
        import('./FeaturedProceduresCarousel').then(
            (mod) => mod.FeaturedProceduresCarousel
        ),
    {
        ssr: false,
        loading: () => <CarouselPlaceholder />,
    }
);

export interface DeferredFeaturedProceduresClientProps {
    initialProcedures: FeaturedProcedurePublic[];
    localizedBasePath: string;
}

export function DeferredFeaturedProceduresClient({
    initialProcedures,
    localizedBasePath,
}: DeferredFeaturedProceduresClientProps) {
    const [visible, setVisible] = useState(false);
    const hostRef = useRef<HTMLDivElement>(null);
    const idleIdRef = useRef<number | null>(null);
    const timeoutIdRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        const node = hostRef.current;
        if (!node) return;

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
                idleIdRef.current = idleGlobal.requestIdleCallback(() => runReveal(), {
                    timeout: 1200,
                });
                return;
            }
            timeoutIdRef.current = globalThis.setTimeout(runReveal, 220);
        };

        if (typeof IntersectionObserver === 'undefined') {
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
            { rootMargin: '0px 0px 160px 0px', threshold: 0.01 }
        );
        observer.observe(node);

        return () => {
            observer.disconnect();
            const idleGlobal = globalThis as IdleCapableGlobal;
            if (
                idleIdRef.current !== null &&
                typeof idleGlobal.cancelIdleCallback === 'function'
            ) {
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
                <FeaturedProceduresCarouselLazy
                    procedures={initialProcedures}
                    localizedBasePath={localizedBasePath}
                />
            ) : (
                <CarouselPlaceholder />
            )}
        </div>
    );
}

export default DeferredFeaturedProceduresClient;
