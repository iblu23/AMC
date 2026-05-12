/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { headers } from 'next/headers';
import PageIntroBackground from '@/components/PageIntroBackground';
import { buildMedicalClinicSchema, buildLocalBusinessSchema } from '@/lib/medicalSchema';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';

// ISR: contact details change rarely — revalidate hourly
export const revalidate = 3600;

const ContactComponent = dynamic(() => import('@/components/Contact'));

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('kontakt', locale);
    return generatePageMetadata(
        applyPageSeoOverride(
            {
                title: 'Contact Art Medical Center – Book Your Consultation',
                description:
                    'Get in touch with Art Medical Center AMC in Szczecin, Poland. Book a consultation for plastic surgery or aesthetic medicine. Phone: +48 797 702 401.',
                canonical: '/kontakt',
                keywords: [
                    'contact plastic surgeon',
                    'book consultation',
                    'Art Medical Center contact',
                    'konsultacja chirurgia plastyczna Szczecin',
                ],
                locale,
            },
            override
        )
    );
}

const schemas = [buildMedicalClinicSchema(), buildLocalBusinessSchema()];

export default async function ContactPage() {
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;

    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            {schemas.map((schema, i) => (
                <script
                    key={i}
                    nonce={cspNonce}
                    suppressHydrationWarning
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
                />
            ))}
            <PageIntroBackground />
            <ContactComponent />
        </div>
    );
}
