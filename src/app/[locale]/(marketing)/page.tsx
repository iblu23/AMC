/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { headers } from 'next/headers';
import Hero from '@/components/Hero';
import DeferredHomeSections from '@/components/DeferredHomeSections';
import { ScrollNarrativeSection } from '@/components/motion/ScrollNarrativeSection';
import {
    buildMedicalClinicSchema,
    buildWebSiteSchema,
    buildOrganizationSchema,
    buildLocalBusinessSchema,
    buildPhysicianSchema,
    buildLocationAggregateRatingSchema,
} from '@/lib/medicalSchema';
import { serializeJsonLd } from '@/lib/jsonLd';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { DOCTORS, SEO_CONFIG } from '@/lib/seoConfig';

const AboutSection = dynamic(() => import('@/components/AboutSection'), {
    loading: () => (
        <div className="min-h-[420px] rounded-3xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 dark:from-white/10 dark:via-white/6 dark:to-white/8 animate-pulse" />
    ),
});

const FeaturedGallery = dynamic(() => import('@/components/FeaturedGallery'), {
    loading: () => (
        <div className="min-h-[420px] rounded-3xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 dark:from-white/10 dark:via-white/6 dark:to-white/8 animate-pulse" />
    ),
});

const Partners = dynamic(() => import('@/components/Partners'), {
    loading: () => <div className="min-h-[260px]" aria-hidden="true" />,
});

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    return generatePageMetadata({
        title: 'Plastic Surgery Poland | Luxury Plastic Surgery Europe | Szczecin',
        description:
            'Plastic surgery Poland authority page for international and domestic patients. Luxury plastic surgery Europe pathways in Szczecin with breast augmentation, facelift, rhinoplasty, and body contouring planning.',
        canonical: '/',
        keywords: [
            'plastic surgery poland',
            'luxury plastic surgery europe',
            'plastic surgery szczecin',
            'luxury plastic surgery poland',
            'aesthetic medicine',
            'rhinoplasty Europe',
            'breast augmentation Poland',
            'chirurgia plastyczna',
            'medycyna estetyczna Szczecin',
        ],
        locale,
    });
}

const schemas = [
    buildMedicalClinicSchema(),
    buildWebSiteSchema(),
    buildOrganizationSchema(),
    buildLocalBusinessSchema(),
    {
        '@context': 'https://schema.org',
        '@type': 'MedicalBusiness',
        '@id': `${SEO_CONFIG.siteUrl}/#medical-business`,
        name: SEO_CONFIG.clinic.name,
        url: SEO_CONFIG.siteUrl,
        areaServed: [
            { '@type': 'Country', name: 'Poland' },
            { '@type': 'Country', name: 'Germany' },
            { '@type': 'Country', name: 'United Kingdom' },
            { '@type': 'Country', name: 'United States' },
        ],
        medicalSpecialty: ['Plastic Surgery', 'Aesthetic Medicine'],
    },
    buildPhysicianSchema(DOCTORS[0]),
    buildLocationAggregateRatingSchema(4.9, 248),
];

export default async function HomePage() {
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;

    return (
        <div className="pt-0">
            {schemas.map((schema, i) => (
                <script
                    key={i}
                    nonce={cspNonce}
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
                />
            ))}
            <ScrollNarrativeSection
                narrativeId="hero-intro"
                depthPlane="foreground"
                revealOffset={18}
            >
                <Hero />
            </ScrollNarrativeSection>

            <ScrollNarrativeSection
                narrativeId="gallery-about"
                depthPlane="midground"
                revealOffset={30}
            >
                <section
                    data-bp="gallery-about"
                    className="bg-transparent relative z-10 contain-content"
                    style={{
                        paddingTop: 'var(--section-gap-hero-gallery, 1rem)',
                        paddingBottom: 'var(--section-gap-gallery-procedures, 0)',
                    }}
                >
                    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[40%_60%] xl:grid-cols-[42%_58%] xl:gap-8">
                            <FeaturedGallery />
                            <div className="h-full">
                                <AboutSection />
                            </div>
                        </div>
                    </div>
                </section>
            </ScrollNarrativeSection>

            <DeferredHomeSections />
            <Partners />
        </div>
    );
}
