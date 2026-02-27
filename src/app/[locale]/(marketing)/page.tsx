/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import Hero from '@/components/Hero';
import {
    buildMedicalClinicSchema,
    buildWebSiteSchema,
    buildOrganizationSchema,
    buildLocalBusinessSchema,
} from '@/lib/medicalSchema';
import { generatePageMetadata } from '@/lib/generatePageMetadata';

const AboutSection = dynamic(() => import('@/components/AboutSection'));
const FeaturedProcedures = dynamic(() => import('@/components/FeaturedProcedures'));
const FeaturedGallery = dynamic(() => import('@/components/FeaturedGallery'));
const News = dynamic(() => import('@/components/News'));
const Testimonials = dynamic(() => import('@/components/Testimonials'));

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    return generatePageMetadata({
        title: 'Plastic Surgery & Aesthetic Medicine Clinic Szczecin',
        description:
            'Board-certified plastic surgery and aesthetic medicine at Art Medical Center AMC in Szczecin, Poland. Rhinoplasty, breast augmentation, facelift, and more.',
        canonical: '/',
        keywords: [
            'plastic surgery Szczecin',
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
];

export default function HomePage() {
    return (
        <div className="pt-0">
            {schemas.map((schema, i) => (
                <script
                    key={i}
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
                />
            ))}
            <Hero />

            <section
                data-bp="gallery-about"
                className="bg-transparent relative z-10 contain-content"
                style={{
                    paddingTop: 'var(--section-gap-hero-gallery, 1rem)',
                    paddingBottom: 'var(--section-gap-gallery-procedures, 0)',
                }}
            >
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                    <div className="grid grid-cols-1 lg:grid-cols-[35%_65%] gap-6">
                        <div className="h-full">
                            <FeaturedGallery />
                        </div>
                        <div className="h-full">
                            <AboutSection />
                        </div>
                    </div>
                </div>
            </section>

            <div
                data-bp="featured-procedures"
                className="content-defer"
                style={{ paddingBottom: 'var(--section-gap-procedures-news, 0)' }}
            >
                <FeaturedProcedures />
            </div>
            <div
                data-bp="news"
                className="content-defer"
                style={{ paddingBottom: 'var(--section-gap-news-partners, 4rem)' }}
            >
                <News />
            </div>
            <div className="content-defer">
                <Testimonials />
            </div>
        </div>
    );
}
