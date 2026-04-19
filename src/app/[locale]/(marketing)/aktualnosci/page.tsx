/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import InternalLinkHierarchyPanel from '@/components/seo/InternalLinkHierarchyPanel';
import NewsPageClient from './_client';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    return generatePageMetadata({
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
    });
}

export default async function NewsPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;

    return (
        <>
            <InternalLinkHierarchyPanel locale={(locale as 'pl' | 'en' | 'de') || 'pl'} />
            <NewsPageClient />
        </>
    );
}
