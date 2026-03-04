/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { query } from '@/db/drizzle';
import { generatePageMetadata } from '@/lib/generatePageMetadata';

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
        `SELECT title, slug, summary, content, image_url, seo_metadata, updated_at
         FROM patient_content
         WHERE is_published = 1 AND slug = $1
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
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const item = await getPatientContentBySlug(slug);

    if (!item) {
        notFound();
    }

    return (
        <div className="pt-32 pb-24 min-h-screen">
            <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
                    {item.title}
                </h1>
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
