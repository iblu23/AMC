'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';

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
            { rootMargin: '200px 0px 200px 0px', threshold: 0 }
        );

        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    return (
        <div ref={hostRef}>
            {visible ? (
                <TestimonialsClientLazy
                    initialTestimonials={initialTestimonials}
                    initialTotalReviewCount={initialTotalReviewCount}
                />
            ) : null}
        </div>
    );
}
