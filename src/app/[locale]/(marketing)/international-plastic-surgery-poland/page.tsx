/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';
import { serializeJsonLd } from '@/lib/jsonLd';
import { buildMedicalClinicSchema, buildFAQSchema } from '@/lib/medicalSchema';
import PillarPageClient from '@/components/international/PillarPageClient';
import { PILLAR_FAQS } from '@/components/international/internationalData';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('international-plastic-surgery-poland', locale);
    return generatePageMetadata(applyPageSeoOverride({
        title: 'International Plastic Surgery Poland — Medical Tourism Szczecin',
        description:
            'World-class plastic surgery in Szczecin, Poland, led by Dr. Artur Śliwiński with over 30 years of experience. Save 50–70% on rhinoplasty, breast augmentation, facelift & more. EU-certified, multilingual team. Book your online consultation today.',
        canonical: '/international-plastic-surgery-poland',
        keywords: [
            'plastic surgery Poland',
            'medical tourism Poland',
            'cosmetic surgery abroad',
            'Szczecin plastic surgery',
            'rhinoplasty Poland',
            'breast augmentation Poland',
            'facelift Poland',
            'plastic surgery Europe',
            'affordable plastic surgery EU',
            'international patient plastic surgery',
            'plastic surgery near Berlin',
            'chirurgia plastyczna Szczecin',
            'Schönheitschirurgie Polen',
        ],
        locale,
    }, override));
}

const clinicSchema = buildMedicalClinicSchema();
const faqSchema = buildFAQSchema(PILLAR_FAQS);

export default async function InternationalPlasticSurgeryPolandPage() {
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;

    return (
        <div className="pt-0">
            <script
                nonce={cspNonce}
                suppressHydrationWarning
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: serializeJsonLd(clinicSchema) }}
            />
            <script
                nonce={cspNonce}
                suppressHydrationWarning
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqSchema) }}
            />
            <PillarPageClient />
        </div>
    );
}
