/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import DetailedProcedures from '@/components/DetailedProcedures';
import PageIntroBackground from '@/components/PageIntroBackground';
import { PROCEDURES } from '@/lib/seoConfig';
import { buildMedicalProcedureSchema, buildFAQSchema } from '@/lib/medicalSchema';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { serializeJsonLd } from '@/lib/jsonLd';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    return generatePageMetadata({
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
    });
}

const procedureSchemas = PROCEDURES.map((proc) => buildMedicalProcedureSchema(proc));
const allFaqs = PROCEDURES.filter((p) => p.faqs && p.faqs.length > 0).flatMap((p) => p.faqs!);
const schemas = [...procedureSchemas, ...(allFaqs.length > 0 ? [buildFAQSchema(allFaqs)] : [])];

export default async function ProceduresPage() {
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;

    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            {schemas.map((schema, i) => (
                <script
                    key={i}
                    nonce={cspNonce}
                    suppressHydrationWarning
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
                />
            ))}
            <PageIntroBackground />
            <DetailedProcedures />
        </div>
    );
}
