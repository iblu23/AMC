'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const FeaturedProcedures = dynamic(() => import('@/components/FeaturedProcedures'), {
    ssr: false,
    loading: () => null,
});

const News = dynamic(() => import('@/components/News'), {
    ssr: false,
    loading: () => null,
});

const Testimonials = dynamic(() => import('@/components/Testimonials'), {
    ssr: false,
    loading: () => null,
});

export default function DeferredHomeSections() {
    const [showProcedures, setShowProcedures] = useState(false);
    const [showNews, setShowNews] = useState(false);
    const [showTestimonials, setShowTestimonials] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        let newsTimeout: ReturnType<typeof globalThis.setTimeout> | null = null;
        let testimonialsTimeout: ReturnType<typeof globalThis.setTimeout> | null = null;

        const run = () => {
            setShowProcedures(true);
            newsTimeout = globalThis.setTimeout(() => setShowNews(true), 250);
            testimonialsTimeout = globalThis.setTimeout(() => setShowTestimonials(true), 500);
        };

        if ('requestIdleCallback' in window) {
            const idleWindow = window as Window & {
                requestIdleCallback: (
                    callback: () => void,
                    options?: { timeout: number }
                ) => number;
                cancelIdleCallback?: (id: number) => void;
            };

            const idleId = idleWindow.requestIdleCallback(run, { timeout: 2000 });
            return () => {
                idleWindow.cancelIdleCallback?.(idleId);
                if (newsTimeout) globalThis.clearTimeout(newsTimeout);
                if (testimonialsTimeout) globalThis.clearTimeout(testimonialsTimeout);
            };
        }

        const timeoutId = globalThis.setTimeout(run, 900);
        return () => {
            globalThis.clearTimeout(timeoutId);
            if (newsTimeout) globalThis.clearTimeout(newsTimeout);
            if (testimonialsTimeout) globalThis.clearTimeout(testimonialsTimeout);
        };
    }, []);

    return (
        <>
            <div
                data-bp="featured-procedures"
                className="content-defer"
                style={{ paddingBottom: 'var(--section-gap-procedures-news, 0)' }}
            >
                {showProcedures ? <FeaturedProcedures /> : null}
            </div>

            <div
                data-bp="news"
                className="content-defer"
                style={{ paddingBottom: 'var(--section-gap-news-partners, 4rem)' }}
            >
                {showNews ? <News /> : null}
            </div>

            <div className="content-defer">{showTestimonials ? <Testimonials /> : null}</div>
        </>
    );
}
