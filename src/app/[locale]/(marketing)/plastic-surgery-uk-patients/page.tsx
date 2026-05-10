/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';
import { serializeJsonLd } from '@/lib/jsonLd';
import { buildMedicalClinicSchema, buildFAQSchema } from '@/lib/medicalSchema';
import SatellitePageClient from '@/components/international/SatellitePageClient';
import { UK_FAQS } from '@/components/international/internationalData';
import { fetchInternationalShowcasePricing } from '@/server/services/internationalShowcasePricing';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('plastic-surgery-uk-patients', locale);
    return generatePageMetadata(applyPageSeoOverride({
        title: 'Plastic Surgery in Poland for UK Patients — Art Medical Center Szczecin',
        description:
            'Premium plastic surgery in Szczecin, Poland for UK patients, led by Dr. Artur Śliwiński with over 30 years of experience. Save 50–70% on rhinoplasty, breast augmentation, facelift & more. English-speaking team. EU medical standards.',
        canonical: '/plastic-surgery-uk-patients',
        keywords: [
            'plastic surgery Poland UK patients',
            'cosmetic surgery abroad from UK',
            'rhinoplasty Poland',
            'breast augmentation Poland',
            'facelift Poland',
            'plastic surgery Europe UK',
            'Szczecin plastic surgery English',
            'affordable cosmetic surgery Europe',
            'medical tourism Poland UK',
            'plastic surgery near Berlin UK flights',
        ],
        locale,
    }, override));
}

const clinicSchema = buildMedicalClinicSchema();
const faqSchema = buildFAQSchema(UK_FAQS);

export default async function PlasticSurgeryUKPatientsPage() {
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;
    const internationalShowcasePricing = await fetchInternationalShowcasePricing('gb');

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
            <SatellitePageClient
                country="gb"
                title="Plastic Surgery in Poland for UK Patients"
                subtitle="Art Medical Center · Szczecin — Direct Flights from London"
                description="Experience world-class plastic surgery at Art Medical Center in Szczecin, Poland. Our English-speaking team, led by Dr. Artur Śliwiński with over 30 years of experience, delivers EU-standard care at 50–70% less than UK private clinic prices."
                internationalShowcasePricing={internationalShowcasePricing}
            />
        </div>
    );
}
