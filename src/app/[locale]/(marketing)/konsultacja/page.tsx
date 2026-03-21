/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import ConsultationPage from '@/components/ConsultationPage';
import { generatePageMetadata } from '@/lib/generatePageMetadata';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: 'seo.consultation' });

    return generatePageMetadata({
        title: t('title'),
        description: t('description'),
        canonical: '/konsultacja',
        keywords: [
            'consultation',
            'plastic surgery consultation',
            'schedule appointment',
            'konsultacja',
            'konsultacja chirurgia plastyczna',
        ],
        locale,
    });
}

export default function KonsultacjaPage() {
    return <ConsultationPage />;
}
