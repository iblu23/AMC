/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { query } from '@/db/drizzle';
import { generatePageMetadata } from '@/lib/generatePageMetadata';

export const revalidate = 300;

interface StaffDetailRow {
    name: string;
    title: string;
    specialization: string | null;
    specialties: string | null;
    bio: string | null;
    image_url: string | null;
    image_alt: string | null;
    slug: string;
    seo_title: string | null;
    seo_description: string | null;
    seo_keywords: string | null;
    canonical_url: string | null;
}

async function getStaffBySlug(slug: string): Promise<StaffDetailRow | null> {
    const { rows } = await query<StaffDetailRow>(
        `SELECT name, title, specialization, specialties, bio, image_url, image_alt, slug,
                seo_title, seo_description, seo_keywords, canonical_url
         FROM staff
         WHERE is_active = 1 AND slug = $1
         LIMIT 1`,
        [slug]
    );

    return rows[0] ?? null;
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
    const { locale, slug } = await params;
    const staff = await getStaffBySlug(slug);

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
        medical: {
            contentType: 'PhysicianProfile',
            reviewedBy: 'Art Medical Center',
        },
        locale,
    });
}

export default async function StaffDetailPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const staff = await getStaffBySlug(slug);

    if (!staff) {
        notFound();
    }

    return (
        <div className="pt-32 pb-24 min-h-screen">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground">
                    {staff.name}
                </h1>
                <p className="mt-3 text-lg text-foreground/80">
                    {staff.title}
                    {staff.specialization ? ` — ${staff.specialization}` : ''}
                </p>
                {staff.bio ? (
                    <p className="mt-8 whitespace-pre-line leading-relaxed text-foreground/85">
                        {staff.bio}
                    </p>
                ) : null}
            </div>
        </div>
    );
}
