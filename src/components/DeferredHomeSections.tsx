'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { ScrollNarrativeSection } from '@/components/motion/ScrollNarrativeSection';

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
    const proceduresRef = useRef<HTMLDivElement>(null);
    const newsRef = useRef<HTMLDivElement>(null);
    const testimonialsRef = useRef<HTMLDivElement>(null);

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

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;

                    if (entry.target === proceduresRef.current) {
                        setShowProcedures(true);
                    }

                    if (entry.target === newsRef.current) {
                        setShowNews(true);
                    }

                    if (entry.target === testimonialsRef.current) {
                        setShowTestimonials(true);
                    }

                    observer.unobserve(entry.target);
                }
            },
            { rootMargin: '300px 0px 300px 0px', threshold: 0.01 }
        );

        if (proceduresRef.current) observer.observe(proceduresRef.current);
        if (newsRef.current) observer.observe(newsRef.current);
        if (testimonialsRef.current) observer.observe(testimonialsRef.current);

        const fallbackId = globalThis.setTimeout(() => {
            setShowProcedures(true);
            setShowNews(true);
            setShowTestimonials(true);
        }, 5000);

        return () => {
            observer.disconnect();
            globalThis.clearTimeout(fallbackId);
        };
    }, []);

    return (
        <>
            <div
                ref={proceduresRef}
                data-bp="featured-procedures"
                className="content-defer"
                style={{ paddingBottom: 'var(--section-gap-procedures-news, 0)' }}
            >
                {showProcedures ? (
                    <ScrollNarrativeSection
                        narrativeId="featured-procedures"
                        pin
                        depthPlane="foreground"
                    >
                        <FeaturedProcedures />
                    </ScrollNarrativeSection>
                ) : null}
            </div>

            <div
                ref={newsRef}
                data-bp="news"
                className="content-defer"
                style={{ paddingBottom: 'var(--section-gap-news-partners, 4rem)' }}
            >
                {showNews ? (
                    <ScrollNarrativeSection
                        narrativeId="news-narrative"
                        depthPlane="midground"
                        revealOffset={32}
                    >
                        <News />
                    </ScrollNarrativeSection>
                ) : null}
            </div>

            <div ref={testimonialsRef} className="content-defer">
                {showTestimonials ? (
                    <ScrollNarrativeSection
                        narrativeId="testimonials-narrative"
                        depthPlane="background"
                        revealOffset={28}
                    >
                        <Testimonials />
                    </ScrollNarrativeSection>
                ) : null}
            </div>
        </>
    );
}
