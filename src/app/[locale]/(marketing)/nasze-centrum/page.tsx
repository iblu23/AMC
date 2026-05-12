/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { unstable_cache } from 'next/cache';
import { headers } from 'next/headers';
import { getLocale } from 'next-intl/server';
import OurCenterContent from '@/components/OurCenterContent';
import PageIntroBackground from '@/components/PageIntroBackground';
import { SectionSkeleton } from '@/components/SkeletonLoader';
import StructuredData from '@/components/StructuredData';
import { buildMedicalClinicSchema, buildOrganizationSchema } from '@/lib/medicalSchema';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';
import {
    normalizeContentImageSources,
    normalizeImageUrl,
    type NewsArticlePublic,
} from '@/lib/newsContent';
import { listNewsInService } from '@/server/services/newsService';
import NewsClient from '@/components/NewsClient';
import TestimonialsClient from '@/components/TestimonialsClient';
import { db } from '@/db/drizzle';
import { contentTranslations, siteSettings, testimonials } from '@/db/schema';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';

// ISR: our-center content changes infrequently — revalidate every 5 min
export const revalidate = 300;

const Services = dynamic(() => import('@/components/Services'));

function getCachedOurCenterNews(locale: string) {
    const lang = locale && locale !== 'pl' ? locale : undefined;
    return unstable_cache(
        () => listNewsInService({ page: 1, limit: 10, publishedOnly: true, lang }),
        ['our-center-news', locale],
        { revalidate: 300, tags: ['news-public'] }
    );
}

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

async function getOurCenterNews(): Promise<NewsArticlePublic[]> {
    try {
        const locale = await getLocale();
        const result = await getCachedOurCenterNews(locale || 'pl')();
        if (!Array.isArray(result.rows) || result.rows.length === 0) return [];
        return result.rows.map((row) => normalizeArticle(row as unknown as NewsArticlePublic));
    } catch {
        return [];
    }
}

// ─── Testimonials data fetch ──────────────────────────────────────────────────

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

function getCachedOurCenterTestimonials(locale: string) {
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
                .limit(30);

            const apiRows: ApiTestimonial[] = rows.map((row) => {
                const reviewRaw = row.reviewDate as unknown;
                const createdAtRaw = row.createdAt as unknown;
                return {
                    id: row.id,
                    author: row.author,
                    content: row.content,
                    rating: row.rating,
                    procedure_name: row.procedureName ?? undefined,
                    doctor_name: row.doctorName ?? undefined,
                    review_date:
                        reviewRaw instanceof Date ? reviewRaw.toISOString() : row.reviewDate,
                    created_at:
                        createdAtRaw instanceof Date
                            ? createdAtRaw.toISOString()
                            : String(row.createdAt),
                };
            });

            if (lang && apiRows.length > 0) {
                const ids = apiRows.map((r) => r.id);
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

                const tMap = new Map<string, Map<string, string>>();
                for (const t of translations) {
                    const key = String(t.entityId);
                    if (!tMap.has(key)) tMap.set(key, new Map());
                    tMap.get(key)!.set(t.fieldName, t.value ?? '');
                }
                for (const row of apiRows) {
                    const fields = tMap.get(String(row.id));
                    if (!fields) continue;
                    for (const [field, value] of fields) {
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
        ['our-center-testimonials', locale],
        { revalidate: 300, tags: ['testimonials-public'] }
    );
}

async function getOurCenterTestimonials(): Promise<{
    testimonials: ApiTestimonial[];
    totalReviewCount: number | null;
}> {
    try {
        const locale = await getLocale();
        return await getCachedOurCenterTestimonials(locale || 'pl')();
    } catch {
        return { testimonials: [], totalReviewCount: null };
    }
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('nasze-centrum', locale);
    return generatePageMetadata(
        applyPageSeoOverride(
            {
                title: 'About Art Medical Center – Our Clinic & Mission',
                description:
                    'Discover Art Medical Center AMC in Szczecin, a plastic surgery and aesthetic medicine clinic founded by Dr. Artur Śliwiński with modern facilities and expert care.',
                canonical: '/nasze-centrum',
                keywords: [
                    'Art Medical Center',
                    'plastic surgery clinic Szczecin',
                    'about AMC',
                    'klinika chirurgii plastycznej',
                ],
                medical: {
                    contentType: 'MedicalClinicPage',
                },
                locale,
            },
            override
        )
    );
}

const schemas = [buildMedicalClinicSchema(), buildOrganizationSchema()];

export default async function OurCenterPage() {
    const [cspNonce, initialNews, { testimonials: initialTestimonials, totalReviewCount }] =
        await Promise.all([
            headers().then((h) => h.get('x-csp-nonce') ?? undefined),
            getOurCenterNews(),
            getOurCenterTestimonials(),
        ]);

    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <StructuredData data={schemas} nonce={cspNonce} testId="our-center" />
            <PageIntroBackground />
            <div className="mb-10">
                <OurCenterContent cspNonce={cspNonce} />
            </div>
            <Suspense fallback={<SectionSkeleton rows={4} />}>
                <Services />
            </Suspense>
            <TestimonialsClient
                initialTestimonials={initialTestimonials}
                initialTotalReviewCount={totalReviewCount}
            />
            <NewsClient initialArticles={initialNews} />
        </div>
    );
}
