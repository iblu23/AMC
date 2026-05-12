/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';
import NewsPageClient from './_client';

// ISR: news index updates frequently — revalidate every 5 min
export const revalidate = 300;

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('aktualnosci', locale);
    return generatePageMetadata(
        applyPageSeoOverride(
            {
                title: 'News & Articles – Plastic Surgery Insights',
                description:
                    'Stay updated with the latest news, insights, and educational articles from Art Medical Center AMC in Szczecin. Expert perspectives on plastic surgery and aesthetic medicine.',
                canonical: '/aktualnosci',
                keywords: [
                    'plastic surgery news',
                    'aesthetic medicine articles',
                    'medical blog',
                    'aktualności chirurgia plastyczna',
                ],
                medical: {
                    contentType: 'MedicalBlog',
                    reviewedBy: 'dr n. med. Artur Śliwiński',
                },
                locale,
            },
            override
        )
    );
}

export default async function NewsPage({ params }: { params: Promise<{ locale: string }> }) {
    await params;

    return <NewsPageClient />;
}
