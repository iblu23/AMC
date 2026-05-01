import type { Metadata } from 'next';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';

export { default } from '../zabiegi/page';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('procedures', locale);
    return generatePageMetadata(
        applyPageSeoOverride(
            {
                title: 'Plastic Surgery & Aesthetic Procedures',
                description:
                    'Explore our full range of plastic surgery and aesthetic medicine procedures at Art Medical Center AMC. Rhinoplasty, breast augmentation, facelift, and more.',
                canonical: '/procedures',
                keywords: [
                    'plastic surgery procedures',
                    'rhinoplasty',
                    'breast augmentation',
                    'facelift',
                    'liposuction',
                    'aesthetic medicine',
                ],
                medical: {
                    contentType: 'MedicalProcedureDirectory',
                    reviewedBy: 'dr n. med. Artur Śliwiński',
                },
                locale,
            },
            override
        )
    );
}
