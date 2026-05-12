/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import ForPatientsSection from '@/components/ForPatients';
import PageIntroBackground from '@/components/PageIntroBackground';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';

// ISR: patient info pages change occasionally — revalidate every 30 min
export const revalidate = 1800;

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('dla-pacjentow', locale);
    return generatePageMetadata(
        applyPageSeoOverride(
            {
                title: 'Patient Information – Prepare for Your Visit',
                description:
                    'Everything you need to know before your visit to Art Medical Center AMC. Pre-operative instructions, post-operative care, recovery guidelines, and patient resources.',
                canonical: '/dla-pacjentow',
                keywords: [
                    'patient information',
                    'pre-operative instructions',
                    'post-op care',
                    'informacje dla pacjentów',
                    'przygotowanie do zabiegu',
                ],
                medical: {
                    contentType: 'PatientInformation',
                    reviewedBy: 'dr n. med. Artur Śliwiński',
                },
                locale,
            },
            override
        )
    );
}

export default async function ForPatientsPage({ params }: { params: Promise<{ locale: string }> }) {
    await params;

    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <PageIntroBackground />
            <ForPatientsSection />
        </div>
    );
}
