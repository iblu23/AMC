/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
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

async function getProcedureBySlug(slug: string): Promise<ProcedureDetailRow | null> {
    const { rows } = await query<ProcedureDetailRow>(
        `SELECT name, slug, category, description, detailed_description, image_url, image_alt,
                seo_title, seo_description, seo_keywords, canonical_url
         FROM procedures
         WHERE is_active = 1 AND slug = $1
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
    const procedure = await getProcedureBySlug(slug);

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
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const procedure = await getProcedureBySlug(slug);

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
