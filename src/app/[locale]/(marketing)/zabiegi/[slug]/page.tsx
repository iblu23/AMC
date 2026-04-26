/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { query } from '@/db/drizzle';
import { toLocalePrefixedPath } from '@/lib/localePublicPaths';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { parseJsonLdSchemaMarkup } from '@/lib/schemaMarkup';
import StructuredData from '@/components/StructuredData';
import DetailedProcedures from '@/components/DetailedProcedures';
import PageIntroBackground from '@/components/PageIntroBackground';
import EatByline from '@/components/EatByline';
import { parseEatCitations, buildEatMedicalWebPageJsonLd, type EatFields } from '@/lib/eatFields';
import { QueryProviders } from '@/app/providers/QueryProviders';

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
    schema_markup: unknown;
    medically_reviewed_at: string | null;
    last_updated_at: string | null;
    citations: unknown;
    reviewer_id: number | null;
    reviewer_name: string | null;
    reviewer_title: string | null;
    reviewer_slug: string | null;
}

interface ProcedureLookupResult {
    procedure: ProcedureDetailRow | null;
    redirectSlug: string | null;
}

let procedureEatColumnsAvailableCache: boolean | null = null;

async function hasProcedureEatColumns(): Promise<boolean> {
    if (procedureEatColumnsAvailableCache !== null) {
        return procedureEatColumnsAvailableCache;
    }

    const { rows } = await query<{ has_column: boolean }>(
        `SELECT EXISTS (
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'procedures'
              AND column_name = 'medically_reviewed_by'
        ) AS has_column`
    );

    procedureEatColumnsAvailableCache = rows[0]?.has_column ?? false;
    return procedureEatColumnsAvailableCache;
}

async function getProcedureBySlug(slug: string): Promise<ProcedureLookupResult> {
    const hasEatColumns = await hasProcedureEatColumns();

    const eatSelect = hasEatColumns
        ? `p.medically_reviewed_at,
                p.last_updated_at,
                p.citations,
                s.id   as reviewer_id,
                s.name as reviewer_name,
                s.title as reviewer_title,
                s.slug as reviewer_slug`
        : `NULL::timestamp as medically_reviewed_at,
                NULL::timestamp as last_updated_at,
                NULL::json as citations,
                NULL::integer as reviewer_id,
                NULL::text as reviewer_name,
                NULL::text as reviewer_title,
                NULL::text as reviewer_slug`;

    const eatJoin = hasEatColumns ? 'LEFT JOIN staff s ON s.id = p.medically_reviewed_by' : '';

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
                COALESCE(psm.canonical_url, p.canonical_url) as canonical_url,
                p.schema_markup,
                ${eatSelect}
         FROM procedures p
         LEFT JOIN procedure_seo_metadata psm ON psm.procedure_id = p.id
         ${eatJoin}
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
            reviewedBy: procedure.reviewer_name ?? 'Art Medical Center',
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
        permanentRedirect(toLocalePrefixedPath(`/procedures/${lookup.redirectSlug}`, locale));
    }

    const procedure = lookup.procedure;

    if (!procedure) {
        notFound();
    }

    const procedureJsonLd = parseJsonLdSchemaMarkup(procedure.schema_markup);

    const eat: EatFields = {
        reviewedBy:
            procedure.reviewer_id != null
                ? {
                      id: procedure.reviewer_id,
                      name: procedure.reviewer_name!,
                      title: procedure.reviewer_title ?? '',
                      slug: procedure.reviewer_slug,
                  }
                : null,
        reviewedAt: procedure.medically_reviewed_at,
        lastUpdatedAt: procedure.last_updated_at,
        citations: parseEatCitations(procedure.citations),
    };

    const eatJsonLd = buildEatMedicalWebPageJsonLd({
        name: procedure.seo_title || procedure.name,
        url: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://artmedicalcenter.pl'}${toLocalePrefixedPath(`/zabiegi/${procedure.slug}`, locale)}`,
        description: (procedure.seo_description || procedure.description) ?? undefined,
        eat,
    });

    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            {procedureJsonLd ? (
                <StructuredData
                    data={procedureJsonLd}
                    scriptId="procedure-detail-jsonld"
                />
            ) : null}
            <StructuredData data={eatJsonLd} scriptId="procedure-eat-jsonld" />
            <PageIntroBackground />
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <EatByline eat={eat} locale={locale} />
            </div>
            <QueryProviders>
                <DetailedProcedures initialProcedureSlug={procedure.slug} />
            </QueryProviders>
        </div>
    );
}
