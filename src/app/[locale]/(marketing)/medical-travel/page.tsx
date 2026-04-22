/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';
import { MedicalTravelWidget } from '@/components/medical-travel/MedicalTravelWidget';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('medical-travel', locale);
    return generatePageMetadata(applyPageSeoOverride({
        title: 'International Medical Travel Concierge',
        description:
            'Premium AI-powered medical travel orchestration for international patients. White-glove healthcare coordination with luxury accommodation, VIP transport, and personalized recovery planning.',
        canonical: '/medical-travel',
        keywords: [
            'medical travel',
            'medical tourism',
            'international healthcare',
            'plastic surgery Poland',
            'medical travel concierge',
            'luxury medical travel',
            'healthcare coordination',
            'patient travel planning',
        ],
        locale,
    }, override));
}

export default function MedicalTravelPage() {
    return <MedicalTravelWidget />;
}
