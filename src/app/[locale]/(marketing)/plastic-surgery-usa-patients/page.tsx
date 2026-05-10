/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';
import { serializeJsonLd } from '@/lib/jsonLd';
import { buildMedicalClinicSchema, buildFAQSchema } from '@/lib/medicalSchema';
import SatellitePageClient from '@/components/international/SatellitePageClient';
import { USA_FAQS } from '@/components/international/internationalData';
import { fetchInternationalShowcasePricing } from '@/server/services/internationalShowcasePricing';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('plastic-surgery-usa-patients', locale);
    return generatePageMetadata(applyPageSeoOverride({
        title: 'Plastic Surgery in Poland for American Patients — Art Medical Center',
        description:
            'Premium plastic surgery in Szczecin, Poland for US patients, led by Dr. Artur Śliwiński with over 30 years of experience. Save 60–75% on rhinoplasty, breast augmentation, facelift & more. English-speaking team. EU medical standards.',
        canonical: '/plastic-surgery-usa-patients',
        keywords: [
            'plastic surgery Poland USA patients',
            'cosmetic surgery abroad from US',
            'rhinoplasty Poland American patients',
            'breast augmentation Europe',
            'facelift Poland USA',
            'affordable plastic surgery Europe',
            'medical tourism Poland USA',
            'Szczecin plastic surgery English',
            'plastic surgery Poland cost comparison US',
            'board certified plastic surgeon Poland',
        ],
        locale,
    }, override));
}

const clinicSchema = buildMedicalClinicSchema();
const faqSchema = buildFAQSchema(USA_FAQS);

export default async function PlasticSurgeryUSAPatientsPage() {
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;
    const internationalShowcasePricing = await fetchInternationalShowcasePricing('us');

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
                country="us"
                title="Plastic Surgery in Poland for American Patients"
                subtitle="Art Medical Center · Szczecin — Via Berlin (BER) Gateway"
                description="Discover premium plastic surgery at Art Medical Center in Szczecin, Poland. Our English-speaking team, led by Dr. Artur Śliwiński with over 30 years of experience, delivers EU-certified care at 60–75% less than US prices. Fly via Berlin for convenient access."
                internationalShowcasePricing={internationalShowcasePricing}
            />
        </div>
    );
}
