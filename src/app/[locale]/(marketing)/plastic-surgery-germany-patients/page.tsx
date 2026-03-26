/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { serializeJsonLd } from '@/lib/jsonLd';
import { buildMedicalClinicSchema, buildFAQSchema } from '@/lib/medicalSchema';
import SatellitePageClient from '@/components/international/SatellitePageClient';
import { GERMANY_FAQS } from '@/components/international/internationalData';

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
    const { locale } = params;
    return generatePageMetadata({
        title: 'Plastische Chirurgie Polen für deutsche Patienten — Art Medical Center',
        description:
            'Plastische Chirurgie in Szczecin, nur 150 km von Berlin. Sparen Sie 50–70% bei Nasenkorrekturen, Brustvergrößerungen und mehr. Deutschsprachiges Team. EU-Standards.',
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
    });
}

const clinicSchema = buildMedicalClinicSchema();
const faqSchema = buildFAQSchema(GERMANY_FAQS);

export default async function PlasticSurgeryGermanyPatientsPage() {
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
            <SatellitePageClient
                country="de"
                title="Plastische Chirurgie in Polen für Deutsche Patienten"
                subtitle="Art Medical Center · Szczecin — Nur 150 km von Berlin"
                description="Erleben Sie erstklassige plastische Chirurgie im Art Medical Center in Szczecin. Unser deutschsprachiges Team bietet höchste EU-Standards bei 50–70% Ersparnis gegenüber deutschen Kliniken."
            />
        </div>
    );
}
