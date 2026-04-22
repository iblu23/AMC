/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { CookiePolicyContent } from '@/components/cookies/CookiePolicyContent';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('polityka-cookies', locale);
    return generatePageMetadata(
        applyPageSeoOverride(
            {
                title: 'Polityka Cookies',
                description: 'Polityka dotycząca plików cookies w Art Medical Center',
                canonical: '/polityka-cookies',
                locale,
            },
            override
        )
    );
}

export default function CookiePolicyPage() {
    return <CookiePolicyContent />;
}
