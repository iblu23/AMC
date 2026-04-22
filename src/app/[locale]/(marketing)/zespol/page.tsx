/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { SEO_CONFIG } from '@/lib/seoConfig';
import { buildMedicalClinicSchema } from '@/lib/medicalSchema';
import { buildStaffJsonLd, generateSeoSlug } from '@/lib/staffSeo';
import { listStaffInService } from '@/server/services/staffService';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';
import { serializeJsonLd } from '@/lib/jsonLd';
import StaffPageClient from './_client';

export const revalidate = 300;

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('zespol', locale);
    return generatePageMetadata(applyPageSeoOverride({
        title: 'Our Medical Team – Board-Certified Specialists',
        description:
            'Meet the expert team at Art Medical Center AMC in Szczecin. Led by Dr. Artur Śliwiński, a board-certified plastic surgeon with 15+ years of experience.',
        canonical: '/zespol',
        keywords: [
            'plastic surgeon Szczecin',
            'Dr Artur Śliwiński',
            'medical team',
            'board-certified plastic surgeon',
            'zespół medyczny',
        ],
        medical: {
            contentType: 'MedicalTeamPage',
        },
        locale,
    }, override));
}

export default async function StaffPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale: _locale } = await params;
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;
    const staffMembers = (await listStaffInService({ activeOnly: true })).filter(
        (member) => Number((member as Record<string, unknown>).is_active ?? 0) === 1
    ) as Array<Record<string, unknown>>;

    const staffSchemas = staffMembers.map((member) => {
        const slug = (
            typeof member.slug === 'string' && member.slug.trim().length > 0
                ? member.slug
                : generateSeoSlug(String(member.name ?? ''))
        ).trim();

        return buildStaffJsonLd(
            {
                name: String(member.name ?? ''),
                title:
                    typeof member.title === 'string' && member.title.length > 0
                        ? member.title
                        : undefined,
                slug,
                canonicalUrl:
                    typeof member.canonical_url === 'string' && member.canonical_url.length > 0
                        ? member.canonical_url
                        : undefined,
                specialization:
                    typeof member.specialization === 'string' && member.specialization.length > 0
                        ? member.specialization
                        : undefined,
                specialties:
                    typeof member.specialties === 'string' && member.specialties.length > 0
                        ? member.specialties
                        : undefined,
                bio:
                    typeof member.bio === 'string' && member.bio.length > 0
                        ? member.bio
                        : undefined,
                seoDescription:
                    typeof member.seo_description === 'string' && member.seo_description.length > 0
                        ? member.seo_description
                        : undefined,
                imageUrl:
                    typeof member.image_url === 'string' && member.image_url.length > 0
                        ? member.image_url
                        : undefined,
                imageAlt:
                    typeof member.image_alt === 'string' && member.image_alt.length > 0
                        ? member.image_alt
                        : undefined,
                email:
                    typeof member.email === 'string' && member.email.length > 0
                        ? member.email
                        : undefined,
                phone:
                    typeof member.phone === 'string' && member.phone.length > 0
                        ? member.phone
                        : undefined,
                seoKeywords:
                    typeof member.seo_keywords === 'string' && member.seo_keywords.length > 0
                        ? member.seo_keywords
                        : undefined,
            },
            SEO_CONFIG.siteUrl,
            SEO_CONFIG.clinic.name
        );
    });

    const schemas = [buildMedicalClinicSchema(), ...staffSchemas];

    return (
        <>
            {schemas.map((schema, i) => (
                <script
                    key={i}
                    nonce={cspNonce}
                    suppressHydrationWarning
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
                />
            ))}
            <StaffPageClient />
        </>
    );
}
