'use client';

import dynamic from 'next/dynamic';
import OurCenterContent from '@/components/OurCenterContent';
import { SEO } from '@/components/SEO';
import { buildMedicalClinicSchema, buildOrganizationSchema } from '@/lib/medicalSchema';

const PageIntroBackground = dynamic(() => import('@/components/PageIntroBackground'));
const Services = dynamic(() => import('@/components/Services'));
const Testimonials = dynamic(() => import('@/components/Testimonials'));
const News = dynamic(() => import('@/components/News'));

export default function OurCenterPage() {
    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <SEO
                title="About Art Medical Center – Our Clinic & Mission"
                description="Discover Art Medical Center AMC in Szczecin, a plastic surgery and aesthetic medicine clinic founded by Dr. Artur Śliwiński with modern facilities and expert care."
                canonical="/nasze-centrum"
                keywords={[
                    'Art Medical Center',
                    'plastic surgery clinic Szczecin',
                    'about AMC',
                    'klinika chirurgii plastycznej',
                ]}
                structuredData={[buildMedicalClinicSchema(), buildOrganizationSchema()]}
                medical={{
                    contentType: 'MedicalClinicPage',
                }}
            />
            <PageIntroBackground />
            <div className="mb-10">
                <OurCenterContent />
            </div>
            <Services />
            <Testimonials />
            <News />
        </div>
    );
}
