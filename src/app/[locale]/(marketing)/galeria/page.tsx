/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { headers } from 'next/headers';
import PageIntroBackground from '@/components/PageIntroBackground';
import { buildImageGallerySchema } from '@/lib/medicalSchema';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';
import { serializeJsonLd } from '@/lib/jsonLd';

// ISR: gallery content changes infrequently — revalidate hourly
export const revalidate = 3600;

const GallerySection = dynamic(() => import('@/components/Gallery3D'));

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('galeria', locale);
    return generatePageMetadata(
        applyPageSeoOverride(
            {
                title: 'Before & After Gallery – Plastic Surgery Results',
                description:
                    'View before and after photos of plastic surgery and aesthetic medicine procedures at Art Medical Center AMC in Szczecin. Real results from real patients.',
                canonical: '/galeria',
                keywords: [
                    'before after plastic surgery',
                    'rhinoplasty results',
                    'breast augmentation photos',
                    'galeria zdjęć chirurgia plastyczna',
                ],
                locale,
            },
            override
        )
    );
}

const gallerySchema = buildImageGallerySchema([]);

export default async function GalleryPage() {
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;

    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <script
                nonce={cspNonce}
                suppressHydrationWarning
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: serializeJsonLd(gallerySchema) }}
            />
            <PageIntroBackground />
            <GallerySection />
        </div>
    );
}
