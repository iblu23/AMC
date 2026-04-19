/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import ForPatientsSection from '@/components/ForPatients';
import PageIntroBackground from '@/components/PageIntroBackground';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import InternalLinkHierarchyPanel from '@/components/seo/InternalLinkHierarchyPanel';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    return generatePageMetadata({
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
    });
}

export default async function ForPatientsPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;

    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <PageIntroBackground />
            <InternalLinkHierarchyPanel locale={(locale as 'pl' | 'en' | 'de') || 'pl'} />
            <ForPatientsSection />
        </div>
    );
}
