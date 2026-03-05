/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { MedicalTravelWidget } from '@/components/medical-travel/MedicalTravelWidget';

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
    const { locale } = params;
    return generatePageMetadata({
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
    });
}

export default function MedicalTravelPage() {
    return <MedicalTravelWidget />;
}
