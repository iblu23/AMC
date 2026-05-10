'use client';

import dynamic from 'next/dynamic';
import { startTransition, useEffect, useRef, useState } from 'react';
import type { FeaturedProcedurePublic } from './featuredProceduresShared';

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

    useEffect(() => {
        const node = hostRef.current;
        if (!node) return;

        const reveal = () => startTransition(() => setVisible(true));

        if (typeof IntersectionObserver === 'undefined') {
            reveal();
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    observer.disconnect();
                    reveal();
                }
            },
            { rootMargin: '0px 0px 400px 0px', threshold: 0.01 }
        );
        observer.observe(node);

        return () => observer.disconnect();
    }, []);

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
