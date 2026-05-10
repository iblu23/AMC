import { Suspense } from 'react';
import { unstable_cache } from 'next/cache';
import { getLocale } from 'next-intl/server';
import { ScrollNarrativeSection } from '@/components/motion/ScrollNarrativeSection';
import { HomeRecommendedIntro } from '@/components/home/HomeRecommendedIntro';
import { DeferredFeaturedProceduresClient } from '@/components/home/DeferredFeaturedProceduresClient';
import {
    resolveProceduresBasePathForLocale,
    type FeaturedProcedurePublic,
} from '@/components/home/featuredProceduresShared';
import { DeferredNewsClient } from '@/components/home/DeferredNewsClient';
import { DeferredTestimonialsClient } from '@/components/home/DeferredTestimonialsClient';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import {
    normalizeContentImageSources,
    normalizeImageUrl,
    type NewsArticlePublic,
} from '@/lib/newsContent';
import { listFeaturedProceduresInService } from '@/server/services/proceduresService';
import { db } from '@/db/drizzle';
import { contentTranslations, siteSettings, testimonials } from '@/db/schema';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';

// ─── Shared server utility ────────────────────────────────────────────────────

function resolveBaseUrl(): string {
    if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
    if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
    const port = process.env.PORT ?? '3000';
    return `http://127.0.0.1:${port}`;
}

// ─── News data fetch (inlined from News.tsx) ──────────────────────────────────

type NewsApiPayload = { success?: boolean; data?: NewsArticlePublic[] };

function normalizeArticle(article: NewsArticlePublic): NewsArticlePublic {
    const normalizedContent = normalizeContentImageSources(article.content || '');
    const normalizedExcerpt = article.excerpt?.trim()
        ? article.excerpt
        : normalizedContent
              .replace(/<[^>]+>/g, '')
              .trim()
              .slice(0, 220);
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
        const baseUrl = resolveBaseUrl();
        const response = await fetch(
            `${baseUrl}/api/news?page=1&limit=6&published_only=true&featured=true${langParam}`,
            { next: { revalidate: 300, tags: ['news-public', 'news-featured'] } }
        );
        if (!response.ok) return [];
        const payload = (await response.json()) as NewsApiPayload;
        if (!payload.success || !Array.isArray(payload.data)) return [];
        return payload.data.map(normalizeArticle);
    } catch {
        return [];
    }
}

// ─── Featured procedures data fetch (Procedures Manager → carousel) ──────────

const FEATURED_PROCEDURES_LIMIT = 8;

function pickString(value: unknown): string | null {
    return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function pickNumber(value: unknown): number | null {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string') {
        const parsed = Number(value);
        if (Number.isFinite(parsed)) return parsed;
    }
    return null;
}

/**
 * Maps a raw row from `/api/procedures/featured` (mirroring
 * `procedures.repository.ts#listFeaturedProcedures` SELECT columns) to the
 * trimmed public shape consumed by the carousel.
 */
function normalizeFeaturedProcedure(row: Record<string, unknown>): FeaturedProcedurePublic | null {
    const id = pickNumber(row.id);
    const slug = pickString(row.slug);
    const name = pickString(row.name);
    if (id === null || !slug || !name) return null;
    return {
        id,
        slug,
        name,
        description: pickString(row.description),
        detailed_description: pickString(row.detailed_description),
        category: pickString(row.category),
        subcategory: pickString(row.subcategory),
        duration_minutes: pickNumber(row.duration_minutes),
        image_url: pickString(row.image_url),
        image_alt: pickString(row.image_alt),
        is_featured:
            typeof row.is_featured === 'number' || typeof row.is_featured === 'boolean'
                ? row.is_featured
                : null,
        order_index: pickNumber(row.order_index),
    };
}

/**
 * Server-side loader (no HTTP self-request). The previous implementation
 * fetched `/api/procedures/featured` via `resolveBaseUrl()`; local dev
 * defaulted to port 3001 while Next.js listens on 3000, so the carousel
 * silently received an empty list (“Polecane zabiegi pojawią się tu wkrótce.”).
 * Matches invalidation + TTL of the public API and `/zabiegi` listing cache.
 */
function getCachedHomeFeaturedProcedures(locale: string) {
    const lang = locale && locale !== 'pl' ? locale : undefined;
    return unstable_cache(
        () => listFeaturedProceduresInService(FEATURED_PROCEDURES_LIMIT, lang),
        ['home-featured-procedures', locale],
        { revalidate: 300, tags: ['procedures', 'procedures-public-featured'] }
    );
}

async function getInitialFeaturedProcedures(): Promise<FeaturedProcedurePublic[]> {
    try {
        const locale = await getLocale();
        const rows = await getCachedHomeFeaturedProcedures(locale || 'pl')();
        if (!Array.isArray(rows) || rows.length === 0) return [];
        return rows
            .map((row) => normalizeFeaturedProcedure(row as Record<string, unknown>))
            .filter((item): item is FeaturedProcedurePublic => item !== null);
    } catch {
        return [];
    }
}

async function FeaturedProceduresSection() {
    const [locale, initialProcedures] = await Promise.all([
        getLocale(),
        getInitialFeaturedProcedures(),
    ]);
    const localizedBasePath = resolveProceduresBasePathForLocale(locale);

    return (
        <DeferredFeaturedProceduresClient
            initialProcedures={initialProcedures}
            localizedBasePath={localizedBasePath}
        />
    );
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

function mapTestimonialRow(row: typeof testimonials.$inferSelect): ApiTestimonial {
    const reviewRaw = row.reviewDate as unknown;
    const createdAtRaw = row.createdAt as unknown;
    const reviewDateValue = reviewRaw instanceof Date ? reviewRaw.toISOString() : row.reviewDate;
    const createdAtValue =
        createdAtRaw instanceof Date ? createdAtRaw.toISOString() : String(row.createdAt);

    return {
        id: row.id,
        author: row.author,
        content: row.content,
        rating: row.rating,
        procedure_name: row.procedureName ?? undefined,
        doctor_name: row.doctorName ?? undefined,
        review_date: reviewDateValue,
        created_at: createdAtValue,
    };
}

const TESTIMONIALS_LIMIT = 30;

function getCachedHomeTestimonials(locale: string) {
    const lang = locale && locale !== 'pl' ? locale : undefined;
    return unstable_cache(
        async () => {
            const rows = await db
                .select()
                .from(testimonials)
                .where(eq(testimonials.isVisible, 1))
                .orderBy(
                    sql`${testimonials.reviewDate} DESC NULLS LAST`,
                    desc(testimonials.createdAt)
                )
                .limit(TESTIMONIALS_LIMIT);

            const apiRows = rows.map(mapTestimonialRow);

            if (lang && apiRows.length > 0) {
                const ids = apiRows.map((row) => row.id);
                const translations = await db
                    .select({
                        entityId: contentTranslations.entityId,
                        fieldName: contentTranslations.fieldName,
                        value: contentTranslations.value,
                    })
                    .from(contentTranslations)
                    .where(
                        and(
                            eq(contentTranslations.entityType, 'testimonials'),
                            eq(contentTranslations.lang, lang),
                            inArray(contentTranslations.entityId, ids)
                        )
                    );

                const translatedFieldsByEntity = new Map<string, Map<string, string>>();
                for (const translation of translations) {
                    const key = String(translation.entityId);
                    if (!translatedFieldsByEntity.has(key)) {
                        translatedFieldsByEntity.set(key, new Map());
                    }
                    translatedFieldsByEntity
                        .get(key)!
                        .set(translation.fieldName, translation.value ?? '');
                }

                for (const row of apiRows) {
                    const translatedFields = translatedFieldsByEntity.get(String(row.id));
                    if (!translatedFields) continue;
                    for (const [field, value] of translatedFields) {
                        if (value) (row as Record<string, unknown>)[field] = value;
                    }
                }
            }

            const settingsRows = await db
                .select({ value: siteSettings.value })
                .from(siteSettings)
                .where(eq(siteSettings.key, 'testimonials_total_review_count'))
                .limit(1);
            const totalReviewCount = settingsRows[0]?.value ? Number(settingsRows[0].value) : null;

            return { testimonials: apiRows, totalReviewCount };
        },
        ['home-testimonials', locale],
        { revalidate: 300, tags: ['testimonials-public'] }
    );
}

async function getInitialTestimonials(): Promise<{
    testimonials: ApiTestimonial[];
    totalReviewCount: number | null;
}> {
    try {
        const locale = await getLocale();
        return await getCachedHomeTestimonials(locale || 'pl')();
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
                className="content-defer relative z-[40] isolate pointer-events-auto"
                style={{ paddingBottom: 0 }}
            >
                <ScrollNarrativeSection narrativeId="featured-procedures" depthPlane="foreground">
                    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 pt-4 sm:pt-6">
                        <HomeRecommendedIntro />
                        <ErrorBoundary
                            fallback={
                                <SectionFallback label="Unable to load featured procedures" />
                            }
                        >
                            <Suspense
                                fallback={<SectionFallback label="Loading featured procedures" />}
                            >
                                <FeaturedProceduresSection />
                            </Suspense>
                        </ErrorBoundary>
                    </div>
                </ScrollNarrativeSection>
            </div>

            <div
                data-bp="news"
                className="content-defer relative z-10 isolate"
                style={{ paddingBottom: 0 }}
            >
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

            <div className="content-defer relative z-[5] isolate">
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
