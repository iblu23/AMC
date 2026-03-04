/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { getActiveStaffBySlug } from '@/server/services/staffPublicService';
import StaffPageClient from '../_client';

export const revalidate = 300;

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
    const { locale, slug } = await params;
    const staff = await getActiveStaffBySlug(slug, locale);

    if (!staff) {
        return generatePageMetadata({
            title: 'Specjalista',
            description: 'Profil specjalisty',
            canonical: `/zespol/${slug}`,
            noIndex: true,
            locale,
        });
    }

    const description =
        staff.seo_description ||
        staff.bio ||
        `${staff.name}${staff.specialization ? ` — ${staff.specialization}` : ''}`;

    const keywords = (staff.seo_keywords || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

    return generatePageMetadata({
        title: staff.seo_title || `${staff.name}${staff.title ? ` — ${staff.title}` : ''}`,
        description,
        canonical: staff.canonical_url || `/zespol/${staff.slug}`,
        keywords,
        image: staff.image_url || undefined,
        imageAlt: staff.image_alt || staff.name,
        imageWidth: undefined,
        imageHeight: undefined,
        medical: {
            contentType: 'PhysicianProfile',
            reviewedBy: 'Art Medical Center',
        },
        locale,
    });
}

export default async function StaffDetailPage({
    params,
}: {
    params: Promise<{ locale: string; slug: string }>;
}) {
    const { locale, slug } = await params;
    const staff = await getActiveStaffBySlug(slug, locale);

    if (!staff) {
        notFound();
    }

    // Render the full team page — StaffPageClient reads the slug from the
    // URL pathname and auto-opens the matching modal, giving the same
    // experience as client-side navigation into the modal.
    return <StaffPageClient />;
}
