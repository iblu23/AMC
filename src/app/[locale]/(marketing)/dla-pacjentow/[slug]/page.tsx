/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { query } from '@/db/drizzle';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import StructuredData from '@/components/StructuredData';
import EatByline from '@/components/EatByline';
import { parseEatCitations, buildEatMedicalWebPageJsonLd, type EatFields } from '@/lib/eatFields';

export const revalidate = 300;

interface PatientSeoMetadata {
    seoTitle?: string;
    metaDescription?: string;
    focusKeyword?: string;
}

interface PatientContentDetailRow {
    title: string;
    slug: string;
    summary: string | null;
    content: string | null;
    image_url: string | null;
    seo_metadata: PatientSeoMetadata | string | null;
    updated_at: string;
    medically_reviewed_at: string | null;
    last_updated_at: string | null;
    citations: unknown;
    reviewer_id: number | null;
    reviewer_name: string | null;
    reviewer_title: string | null;
    reviewer_slug: string | null;
}

function toSeoMetadata(value: PatientContentDetailRow['seo_metadata']): PatientSeoMetadata {
    if (!value) return {};
    if (typeof value === 'string') {
        try {
            return JSON.parse(value) as PatientSeoMetadata;
        } catch {
            return {};
        }
    }
    return value;
}

async function getPatientContentBySlug(slug: string): Promise<PatientContentDetailRow | null> {
    const { rows } = await query<PatientContentDetailRow>(
        `SELECT pc.title, pc.slug, pc.summary, pc.content, pc.image_url,
                pc.seo_metadata, pc.updated_at,
                pc.medically_reviewed_at, pc.last_updated_at, pc.citations,
                s.id   as reviewer_id,
                s.name as reviewer_name,
                s.title as reviewer_title,
                s.slug as reviewer_slug
         FROM patient_content pc
         LEFT JOIN staff s ON s.id = pc.medically_reviewed_by
         WHERE pc.is_published = 1 AND pc.slug = $1
         LIMIT 1`,
        [slug]
    );

    return rows[0] ?? null;
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
    const { locale, slug } = await params;
    const item = await getPatientContentBySlug(slug);

    if (!item) {
        return generatePageMetadata({
            title: 'Informacja dla pacjentów',
            description: 'Materiał dla pacjentów',
            canonical: `/dla-pacjentow/${slug}`,
            noIndex: true,
            locale,
        });
    }

    const seo = toSeoMetadata(item.seo_metadata);

    return generatePageMetadata({
        title: seo.seoTitle || item.title,
        description: seo.metaDescription || item.summary || item.title,
        canonical: `/dla-pacjentow/${item.slug}`,
        keywords: seo.focusKeyword ? [seo.focusKeyword] : [],
        image: item.image_url || undefined,
        imageAlt: item.title,
        medical: {
            contentType: 'PatientInformation',
            reviewedBy: 'Art Medical Center',
        },
        locale,
    });
}

export default async function PatientContentDetailPage({
    params,
}: {
    params: Promise<{ locale: string; slug: string }>;
}) {
    const { locale, slug } = await params;
    const item = await getPatientContentBySlug(slug);

    if (!item) {
        notFound();
    }

    const eat: EatFields = {
        reviewedBy:
            item.reviewer_id != null
                ? {
                      id: item.reviewer_id,
                      name: item.reviewer_name!,
                      title: item.reviewer_title ?? '',
                      slug: item.reviewer_slug,
                  }
                : null,
        reviewedAt: item.medically_reviewed_at,
        lastUpdatedAt: item.last_updated_at,
        citations: parseEatCitations(item.citations),
    };

    const eatJsonLd = buildEatMedicalWebPageJsonLd({
        name: item.title,
        url: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://artmedicalcenter.pl'}/${locale}/dla-pacjentow/${item.slug}`,
        description: item.summary ?? undefined,
        eat,
    });

    return (
        <div className="pt-32 pb-24 min-h-screen">
            <StructuredData data={eatJsonLd} scriptId="patient-content-eat-jsonld" />
            <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
                    {item.title}
                </h1>
                <EatByline eat={eat} locale={locale} />
                {item.summary ? (
                    <p className="mt-6 text-lg leading-relaxed text-foreground/80">
                        {item.summary}
                    </p>
                ) : null}
                {item.content ? (
                    <div className="mt-8 whitespace-pre-line leading-relaxed text-foreground/85">
                        {item.content}
                    </div>
                ) : null}
            </article>
        </div>
    );
}
