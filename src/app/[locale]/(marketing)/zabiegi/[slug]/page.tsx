/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { query } from '@/db/drizzle';
import { generatePageMetadata } from '@/lib/generatePageMetadata';

export const revalidate = 300;

interface ProcedureDetailRow {
    name: string;
    slug: string;
    category: string | null;
    description: string | null;
    detailed_description: string | null;
    image_url: string | null;
    image_alt: string | null;
    seo_title: string | null;
    seo_description: string | null;
    seo_keywords: string | null;
    canonical_url: string | null;
}

interface ProcedureLookupResult {
    procedure: ProcedureDetailRow | null;
    redirectSlug: string | null;
}

async function getProcedureBySlug(slug: string): Promise<ProcedureLookupResult> {
    const { rows } = await query<ProcedureDetailRow>(
        `SELECT p.name,
                p.slug,
                p.category,
                p.description,
                p.detailed_description,
                p.image_url,
                COALESCE(psm.image_alt, p.image_alt) as image_alt,
                COALESCE(psm.meta_title, p.seo_title) as seo_title,
                COALESCE(psm.meta_description, p.seo_description) as seo_description,
                COALESCE(psm.seo_keywords, p.seo_keywords) as seo_keywords,
                COALESCE(psm.canonical_url, p.canonical_url) as canonical_url
         FROM procedures
         p
         LEFT JOIN procedure_seo_metadata psm ON psm.procedure_id = p.id
         WHERE p.is_active = 1 AND p.slug = $1
         LIMIT 1`,
        [slug]
    );

    if (rows[0]) {
        return { procedure: rows[0], redirectSlug: null };
    }

    const redirectResult = await query<{ new_slug: string }>(
        `SELECT psr.new_slug
         FROM procedure_slug_redirects psr
         INNER JOIN procedures p ON p.id = psr.procedure_id
         WHERE psr.old_slug = $1 AND p.is_active = 1
         LIMIT 1`,
        [slug]
    );

    return {
        procedure: null,
        redirectSlug: redirectResult.rows[0]?.new_slug ?? null,
    };
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
    const { locale, slug } = await params;
    const lookup = await getProcedureBySlug(slug);

    let procedure = lookup.procedure;
    if (!procedure && lookup.redirectSlug) {
        const redirectedLookup = await getProcedureBySlug(lookup.redirectSlug);
        procedure = redirectedLookup.procedure;
    }

    if (!procedure) {
        return generatePageMetadata({
            title: 'Zabieg',
            description: 'Szczegóły zabiegu',
            canonical: `/zabiegi/${slug}`,
            noIndex: true,
            locale,
        });
    }

    const keywords = (procedure.seo_keywords || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

    return generatePageMetadata({
        title: procedure.seo_title || procedure.name,
        description: procedure.seo_description || procedure.description || procedure.name,
        canonical: procedure.canonical_url || `/zabiegi/${procedure.slug}`,
        keywords,
        image: procedure.image_url || undefined,
        imageAlt: procedure.image_alt || procedure.name,
        medical: {
            contentType: 'MedicalProcedure',
            reviewedBy: 'Art Medical Center',
        },
        locale,
    });
}

export default async function ProcedureDetailPage({
    params,
}: {
    params: Promise<{ locale: string; slug: string }>;
}) {
    const { locale, slug } = await params;
    const lookup = await getProcedureBySlug(slug);

    if (lookup.redirectSlug) {
        permanentRedirect(`/${locale}/zabiegi/${lookup.redirectSlug}`);
    }

    const procedure = lookup.procedure;

    if (!procedure) {
        notFound();
    }

    return (
        <div className="pt-32 pb-24 min-h-screen">
            <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
                    {procedure.name}
                </h1>
                {procedure.category ? (
                    <p className="mt-3 text-sm uppercase tracking-wide text-foreground/60">
                        {procedure.category}
                    </p>
                ) : null}
                {procedure.description ? (
                    <p className="mt-6 text-lg leading-relaxed text-foreground/80">
                        {procedure.description}
                    </p>
                ) : null}
                {procedure.detailed_description ? (
                    <div className="mt-8 whitespace-pre-line leading-relaxed text-foreground/85">
                        {procedure.detailed_description}
                    </div>
                ) : null}
            </article>
        </div>
    );
}
