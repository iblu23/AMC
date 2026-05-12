import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ConsultationPageServer } from './_components/ConsultationPage.server';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';

/**
 * ISR Strategy: Time-based + On-demand Revalidation
 * 
 * - Time-based: Page revalidates every 1 hour (3600s) automatically
 * - On-demand: Admin updates trigger revalidateTag('available-doctors')
 * - Edge-safe: Fetch uses next: { tags } for cross-edge consistency
 * 
 * Following AMC 21-System Mesh:
 * - System 10 (Performance): Optimal cache TTL balance
 * - System 19 (Deployment): Safe ISR with rollback capability
 */
export const revalidate = 3600;

/** 
 * Ensure static generation at build time with ISR fallback.
 * Dynamic params handled via generateStaticParams at layout level.
 */
export const dynamic = 'force-static';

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

interface KonsultacjaPageProps {
    params: Promise<{ locale: string }>;
}

export default async function KonsultacjaPage({ params }: KonsultacjaPageProps) {
    const { locale } = await params;

    return <ConsultationPageServer locale={locale} />;
}
