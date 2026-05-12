/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import ConsultationPage from '@/components/ConsultationPage';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';

// ISR: consultation page is mostly static — revalidate hourly
export const revalidate = 3600;

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const [t, override] = await Promise.all([
        getTranslations({ locale, namespace: 'seo.consultation' }),
        loadPageSeoOverride('konsultacja', locale),
    ]);

    return {
        ...generatePageMetadata(
            applyPageSeoOverride(
                {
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
                },
                override
            )
        ),
        other: {
            'link-preload-kwiatek': '<link rel="preload" as="image" href="/Kwiatek.png" fetchpriority="high">',
        },
    };
}

export default function KonsultacjaPage() {
    return <ConsultationPage />;
}
