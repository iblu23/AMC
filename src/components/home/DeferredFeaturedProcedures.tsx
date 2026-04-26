'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

const FeaturedProceduresLazy = dynamic(() => import('@/components/FeaturedProcedures'), {
    ssr: false,
    loading: () => (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="min-h-[180px] rounded-3xl bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 animate-pulse" />
            <div className="min-h-[180px] rounded-3xl bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 animate-pulse" />
        </div>
    ),
});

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

    return <div ref={hostRef}>{visible ? <FeaturedProceduresLazy /> : null}</div>;
}
