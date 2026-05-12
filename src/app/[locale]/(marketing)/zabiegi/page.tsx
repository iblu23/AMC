/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { unstable_cache } from 'next/cache';
import { dehydrate, QueryClient } from '@tanstack/react-query';
import DetailedProcedures from '@/components/DetailedProcedures';
import PageIntroBackground from '@/components/PageIntroBackground';
import StructuredData from '@/components/StructuredData';
import { PROCEDURES } from '@/lib/seoConfig';
import { buildMedicalProcedureSchema, buildFAQSchema } from '@/lib/medicalSchema';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';
import { QueryProviders } from '@/app/providers/QueryProviders';
import { STALE } from '@/lib/queryClient';

// ISR: procedure list changes infrequently — revalidate every 5 min
export const revalidate = 300;

import {
    listProceduresInService,
    listCategoriesInService,
} from '@/server/services/proceduresService';

/**
 * ISR-cached loader for the procedures listing page.
 *
 * Fetches active procedures and categories in parallel. Locale-scoped key
 * prevents cross-locale cache pollution. The `procedures` tag lets future
 * on-demand revalidation (revalidateTag) bust the entry immediately.
 */
function getCachedProcedureListing(locale: string) {
    return unstable_cache(
        () =>
            Promise.all([
                listProceduresInService(locale, true),
                listCategoriesInService(true),
            ]).then(([procedures, categories]) => ({ procedures, categories })),
        ['procedures-listing', locale],
        { revalidate: 300, tags: ['procedures'] }
    );
}

const getProceduresQueryKey = (locale: string) =>
    ['procedures', locale, 'list', { activeOnly: true, search: '' }] as const;

const getProcedureCategoriesQueryKey = (locale: string) =>
    ['procedures', locale, 'categories', { activeOnly: true }] as const;

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('zabiegi', locale);
    return generatePageMetadata(
        applyPageSeoOverride(
            {
                title: 'Plastic Surgery & Aesthetic Procedures',
                description:
                    'Explore our full range of plastic surgery and aesthetic medicine procedures at Art Medical Center AMC. Rhinoplasty, breast augmentation, facelift, and more.',
                canonical: '/zabiegi',
                keywords: [
                    'plastic surgery procedures',
                    'rhinoplasty',
                    'breast augmentation',
                    'facelift',
                    'liposuction',
                    'aesthetic medicine',
                    'zabiegi chirurgia plastyczna',
                ],
                medical: {
                    contentType: 'MedicalProcedureDirectory',
                    reviewedBy: 'dr n. med. Artur Śliwiński',
                },
                locale,
            },
            override
        )
    );
}

export default async function ProceduresPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;

    const { procedures, categories } = await getCachedProcedureListing(locale)();
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: STALE.content,
                gcTime: STALE.content * 3,
            },
        },
    });

    queryClient.setQueryData(getProceduresQueryKey(locale), {
        success: true,
        data: procedures,
    });
    queryClient.setQueryData(getProcedureCategoriesQueryKey(locale), {
        success: true,
        data: categories,
    });

    const dehydratedState = dehydrate(queryClient);

    const procedureSchemas = PROCEDURES.map((proc) =>
        buildMedicalProcedureSchema(proc, { locale })
    );
    const allFaqs = PROCEDURES.filter((p) => p.faqs && p.faqs.length > 0).flatMap((p) => p.faqs!);
    const schemas = [...procedureSchemas, ...(allFaqs.length > 0 ? [buildFAQSchema(allFaqs)] : [])];

    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;

    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <StructuredData
                combine
                data={schemas}
                nonce={cspNonce}
                scriptId="procedures-directory-jsonld"
                testId="procedures-directory"
            />
            <PageIntroBackground />
            <QueryProviders dehydratedState={dehydratedState}>
                <DetailedProcedures initialProcedures={procedures} initialCategories={categories} />
            </QueryProviders>
        </div>
    );
}
