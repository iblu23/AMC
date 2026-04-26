/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import DetailedProcedures from '@/components/DetailedProcedures';
import PageIntroBackground from '@/components/PageIntroBackground';
import StructuredData from '@/components/StructuredData';
import { PROCEDURES } from '@/lib/seoConfig';
import { buildMedicalProcedureSchema, buildFAQSchema } from '@/lib/medicalSchema';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';
import { QueryProviders } from '@/app/providers/QueryProviders';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('zabiegi', locale);
    return generatePageMetadata(applyPageSeoOverride({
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
    }, override));
}

export default async function ProceduresPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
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
            <QueryProviders>
                <DetailedProcedures />
            </QueryProviders>
        </div>
    );
}
