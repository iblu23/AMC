'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

function FeaturedProceduresPlaceholder() {
    return (
        <div
            aria-label="Loading featured procedures"
            aria-busy="true"
            className="min-h-[640px] sm:min-h-[720px] lg:min-h-[780px]"
        >
            <div className="mx-auto mb-12 max-w-[800px] rounded-[2rem] bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 p-8 sm:p-10 animate-pulse">
                <div className="mx-auto mb-5 h-4 w-32 rounded-full bg-primary/[0.08]" />
                <div className="mx-auto mb-4 h-8 w-2/3 rounded-full bg-primary/[0.08]" />
                <div className="mx-auto h-4 w-5/6 rounded-full bg-primary/[0.06]" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                <div className="min-h-[420px] rounded-3xl bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 animate-pulse" />
                <div className="min-h-[420px] rounded-3xl bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 animate-pulse" />
                <div className="hidden min-h-[420px] rounded-3xl bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 animate-pulse xl:block" />
            </div>
        </div>
    );
}

export function DeferredFeaturedProcedures() {
    const [visible, setVisible] = useState(false);
    const hostRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const node = hostRef.current;
        if (!node || typeof IntersectionObserver === 'undefined') {
            setVisible(true);
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    setVisible(true);
                    observer.disconnect();
                }
            },
            { rootMargin: '0px 0px 120px 0px', threshold: 0.01 }
        );

        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    return <div ref={hostRef}>{visible ? <FeaturedProceduresLazy /> : <FeaturedProceduresPlaceholder />}</div>;
}

const FeaturedProceduresLazy = dynamic(() => import('@/components/FeaturedProcedures'), {
    ssr: false,
    loading: () => <FeaturedProceduresPlaceholder />,
});
