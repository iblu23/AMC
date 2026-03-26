/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import UnifiedPriceList from '@/components/UnifiedPriceList';
import PageIntroBackground from '@/components/PageIntroBackground';
import { buildLocalBusinessSchema } from '@/lib/medicalSchema';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { serializeJsonLd } from '@/lib/jsonLd';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    return generatePageMetadata({
        title: 'Price List – Plastic Surgery & Aesthetic Procedures',
        description:
            'Transparent pricing for all plastic surgery and aesthetic medicine procedures at Art Medical Center AMC. Rhinoplasty, breast augmentation, facelift, and more.',
        canonical: '/cennik',
        keywords: [
            'plastic surgery prices',
            'rhinoplasty cost',
            'breast augmentation price',
            'cennik chirurgia plastyczna',
            'ceny zabiegów medycyna estetyczna',
        ],
        locale,
    });
}

const schema = buildLocalBusinessSchema();

export default async function PriceListPage() {
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;

    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-x-hidden">
            <script
                nonce={cspNonce}
                suppressHydrationWarning
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
            />
            <PageIntroBackground />
            <UnifiedPriceList />
        </div>
    );
}
