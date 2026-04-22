/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { PrivacyPolicyContent } from '@/components/privacy/PrivacyPolicyContent';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('polityka-prywatnosci', locale);
    return generatePageMetadata(
        applyPageSeoOverride(
            {
                title: 'Polityka Prywatności',
                description:
                    'Informacje o przetwarzaniu danych osobowych zgodnie z RODO/GDPR',
                canonical: '/polityka-prywatnosci',
                locale,
            },
            override
        )
    );
}

export default function PrivacyPolicyPage() {
    return <PrivacyPolicyContent />;
}
