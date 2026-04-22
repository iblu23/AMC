/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { TermsOfUseContent } from '@/components/terms/TermsOfUseContent';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('regulamin', locale);
    return generatePageMetadata(
        applyPageSeoOverride(
            {
                title: 'Regulamin | Warunki Korzystania',
                description:
                    'Regulamin i warunki korzystania z platformy Art Medical Center — zgodne z RODO/GDPR, HIPAA i ISO 27001.',
                canonical: '/regulamin',
                locale,
            },
            override
        )
    );
}

export default function TermsOfUsePage() {
    return <TermsOfUseContent />;
}
