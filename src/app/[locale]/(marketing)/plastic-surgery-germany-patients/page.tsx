/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';
import { serializeJsonLd } from '@/lib/jsonLd';
import { buildMedicalClinicSchema, buildFAQSchema } from '@/lib/medicalSchema';
import SatellitePageClient from '@/components/international/SatellitePageClient';
import { GERMANY_FAQS } from '@/components/international/internationalData';
import { fetchInternationalShowcasePricing } from '@/server/services/internationalShowcasePricing';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('plastic-surgery-germany-patients', locale);
    return generatePageMetadata(applyPageSeoOverride({
        title: 'Plastische Chirurgie Polen für deutsche Patienten — Art Medical Center',
        description:
            'Plastische Chirurgie in Szczecin, nur 150 km von Berlin, unter der Leitung von Dr. Artur Śliwiński mit über 30 Jahren Erfahrung. Sparen Sie 50–70% bei Nasenkorrekturen, Brustvergrößerungen und mehr. Deutschsprachiges Team. EU-Standards.',
        canonical: '/plastic-surgery-germany-patients',
        keywords: [
            'plastische Chirurgie Polen',
            'Schönheitschirurgie Polen',
            'Nasenkorrektur Polen',
            'Brustvergrößerung Polen',
            'plastic surgery Poland German patients',
            'Szczecin Schönheitschirurgie',
            'Fettabsaugung Polen',
            'Facelifting Polen',
            'medizintourismus Polen',
            'ästhetische Chirurgie Szczecin',
            'plastische Chirurgie Berlin nahe',
        ],
        locale,
    }, override));
}

const clinicSchema = buildMedicalClinicSchema();
const faqSchema = buildFAQSchema(GERMANY_FAQS);

export default async function PlasticSurgeryGermanyPatientsPage() {
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;
    const internationalShowcasePricing = await fetchInternationalShowcasePricing('de');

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
                country="de"
                title="Plastische Chirurgie in Polen für Deutsche Patienten"
                subtitle="Art Medical Center · Szczecin — Nur 150 km von Berlin"
                description="Erleben Sie erstklassige plastische Chirurgie im Art Medical Center in Szczecin. Unser deutschsprachiges Team unter der Leitung von Dr. Artur Śliwiński mit über 30 Jahren Erfahrung bietet höchste EU-Standards bei 50–70% Ersparnis gegenüber deutschen Kliniken."
                internationalShowcasePricing={internationalShowcasePricing}
            />
        </div>
    );
}
