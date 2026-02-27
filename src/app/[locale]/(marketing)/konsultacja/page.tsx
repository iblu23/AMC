/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import ConsultationPage from '@/components/ConsultationPage';
import { generatePageMetadata } from '@/lib/generatePageMetadata';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    return generatePageMetadata({
        title: 'Free Consultation – Schedule Today',
        description:
            'Schedule a free consultation with our board-certified plastic surgeons at Art Medical Center AMC in Szczecin. Choose your specialist, date, and time online.',
        canonical: '/konsultacja',
        keywords: [
            'free consultation',
            'plastic surgery consultation',
            'schedule appointment',
            'bezpłatna konsultacja',
            'konsultacja chirurgia plastyczna',
        ],
        locale,
    });
}

export default function KonsultacjaPage() {
    return <ConsultationPage />;
}
