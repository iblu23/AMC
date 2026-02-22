'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import Hero from '@/components/Hero';
import AboutSection from '@/components/AboutSection';
import FeaturedProcedures from '@/components/FeaturedProcedures';
import { SEO } from '@/components/SEO';
import {
    buildMedicalClinicSchema,
    buildWebSiteSchema,
    buildOrganizationSchema,
    buildLocalBusinessSchema,
} from '@/lib/medicalSchema';

const FeaturedGallery = dynamic(() => import('@/components/FeaturedGallery'), {
    ssr: false,
});

const News = dynamic(() => import('@/components/News'), {
    ssr: false,
});

const Testimonials = dynamic(() => import('@/components/Testimonials'), {
    ssr: false,
});

export default function HomePage() {
    useEffect(() => {
        const heroElement = document.getElementById('start');
        if (heroElement) {
            heroElement.scrollIntoView({ behavior: 'smooth' });
        }
    }, []);

    return (
        <div className="pt-0">
            <SEO
                title="Plastic Surgery & Aesthetic Medicine Clinic Szczecin"
                description="Board-certified plastic surgery and aesthetic medicine at Art Medical Center AMC in Szczecin, Poland. Rhinoplasty, breast augmentation, facelift, and more."
                canonical="/"
                keywords={[
                    'plastic surgery Szczecin',
                    'aesthetic medicine',
                    'rhinoplasty Europe',
                    'breast augmentation Poland',
                    'chirurgia plastyczna',
                    'medycyna estetyczna Szczecin',
                ]}
                structuredData={[
                    buildMedicalClinicSchema(),
                    buildWebSiteSchema(),
                    buildOrganizationSchema(),
                    buildLocalBusinessSchema(),
                ]}
            />
            <Hero />

            <section
                data-bp="gallery-about"
                className="bg-transparent relative z-10"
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
                style={{ paddingBottom: 'var(--section-gap-procedures-news, 0)' }}
            >
                <FeaturedProcedures />
            </div>
            <div data-bp="news" style={{ paddingBottom: 'var(--section-gap-news-partners, 4rem)' }}>
                <News />
            </div>
            <Testimonials />
        </div>
    );
}
