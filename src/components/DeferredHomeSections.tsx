import { Suspense } from 'react';
import { getLocale } from 'next-intl/server';
import { headers } from 'next/headers';
import { ScrollNarrativeSection } from '@/components/motion/ScrollNarrativeSection';
import { DeferredFeaturedProcedures } from '@/components/home/DeferredFeaturedProcedures';
import { DeferredNewsClient } from '@/components/home/DeferredNewsClient';
import { DeferredTestimonialsClient } from '@/components/home/DeferredTestimonialsClient';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import {
    normalizeContentImageSources,
    normalizeImageUrl,
    type NewsArticlePublic,
} from '@/lib/newsContent';

// ─── Shared server utility ────────────────────────────────────────────────────

async function resolveBaseUrl(): Promise<string> {
    const requestHeaders = await headers();
    const host = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host');
    const protocol = requestHeaders.get('x-forwarded-proto') ?? 'http';
    if (!host) return process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
    return `${protocol}://${host}`;
}

// ─── News data fetch (inlined from News.tsx) ──────────────────────────────────

type NewsApiPayload = { success?: boolean; data?: NewsArticlePublic[] };

function normalizeArticle(article: NewsArticlePublic): NewsArticlePublic {
    const normalizedContent = normalizeContentImageSources(article.content || '');
    const normalizedExcerpt = article.excerpt?.trim()
        ? article.excerpt
        : normalizedContent.replace(/<[^>]+>/g, '').trim().slice(0, 220);
    return {
        ...article,
        content: normalizedContent,
        excerpt: normalizedExcerpt,
        image_url: normalizeImageUrl(article.image_url),
    };
}

async function getInitialNews(): Promise<NewsArticlePublic[]> {
    try {
        const locale = await getLocale();
        const langParam = locale && locale !== 'pl' ? `&lang=${locale}` : '';
        const baseUrl = await resolveBaseUrl();
        const response = await fetch(
            `${baseUrl}/api/news?page=1&limit=10&published=true${langParam}`,
            { next: { revalidate: 300, tags: ['news-public'] } }
        );
        if (!response.ok) return [];
        const payload = (await response.json()) as NewsApiPayload;
        if (!payload.success || !Array.isArray(payload.data)) return [];
        return payload.data.map(normalizeArticle);
    } catch {
        return [];
    }
}

// ─── Testimonials data fetch (inlined from Testimonials.tsx) ──────────────────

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

type TestimonialsPayload = {
    success?: boolean;
    data?: { testimonials?: ApiTestimonial[]; totalReviewCount?: number | null };
};

async function getInitialTestimonials(): Promise<{
    testimonials: ApiTestimonial[];
    totalReviewCount: number | null;
}> {
    try {
        const locale = await getLocale();
        const langParam = locale && locale !== 'pl' ? `&lang=${locale}` : '';
        const baseUrl = await resolveBaseUrl();
        const response = await fetch(`${baseUrl}/api/testimonials?limit=30${langParam}`, {
            next: { revalidate: 300, tags: ['testimonials-public'] },
        });
        if (!response.ok) return { testimonials: [], totalReviewCount: null };
        const payload = (await response.json()) as TestimonialsPayload;
        if (!payload.success || !payload.data) return { testimonials: [], totalReviewCount: null };
        return {
            testimonials: Array.isArray(payload.data.testimonials)
                ? payload.data.testimonials
                : [],
            totalReviewCount:
                typeof payload.data.totalReviewCount === 'number'
                    ? payload.data.totalReviewCount
                    : null,
        };
    } catch {
        return { testimonials: [], totalReviewCount: null };
    }
}

// ─── Inline async RSC sub-components ─────────────────────────────────────────

async function NewsSection() {
    const initialArticles = await getInitialNews();
    return <DeferredNewsClient initialArticles={initialArticles} />;
}

async function TestimonialsSection() {
    const { testimonials, totalReviewCount } = await getInitialTestimonials();
    return (
        <DeferredTestimonialsClient
            initialTestimonials={testimonials}
            initialTotalReviewCount={totalReviewCount}
        />
    );
}

// ─── Shared skeleton fallback ─────────────────────────────────────────────────

function SectionFallback({ label }: { label: string }) {
    return (
        <section
            className="relative z-10 py-14"
            aria-label={label}
            aria-live="polite"
            aria-busy="true"
        >
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="min-h-[180px] rounded-3xl bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 animate-pulse" />
                    <div className="min-h-[180px] rounded-3xl bg-gradient-to-br from-white/35 via-white/24 to-white/32 border border-white/25 animate-pulse" />
                </div>
            </div>
        </section>
    );
}

// ─── Export ───────────────────────────────────────────────────────────────────

export default function DeferredHomeSections() {
    return (
        <>
            <div
                data-bp="featured-procedures"
                className="content-defer"
                style={{ paddingBottom: 0 }}
            >
                <ScrollNarrativeSection
                    narrativeId="featured-procedures"
                    pin
                    depthPlane="foreground"
                >
                    <DeferredFeaturedProcedures />
                </ScrollNarrativeSection>
            </div>

            <div data-bp="news" className="content-defer" style={{ paddingBottom: 0 }}>
                <ErrorBoundary fallback={<SectionFallback label="Unable to load news section" />}>
                    <Suspense fallback={<SectionFallback label="Loading news" />}>
                        <ScrollNarrativeSection
                            narrativeId="news-narrative"
                            depthPlane="midground"
                            revealOffset={32}
                        >
                            <NewsSection />
                        </ScrollNarrativeSection>
                    </Suspense>
                </ErrorBoundary>
            </div>

            <div className="content-defer">
                <ErrorBoundary
                    fallback={<SectionFallback label="Unable to load testimonials section" />}
                >
                    <Suspense fallback={<SectionFallback label="Loading testimonials" />}>
                        <ScrollNarrativeSection
                            narrativeId="testimonials-narrative"
                            depthPlane="background"
                            revealOffset={28}
                        >
                            <TestimonialsSection />
                        </ScrollNarrativeSection>
                    </Suspense>
                </ErrorBoundary>
            </div>
        </>
    );
}
