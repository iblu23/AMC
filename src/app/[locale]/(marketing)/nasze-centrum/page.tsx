/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { headers } from 'next/headers';
import OurCenterContent from '@/components/OurCenterContent';
import PageIntroBackground from '@/components/PageIntroBackground';
import { SectionSkeleton } from '@/components/SkeletonLoader';
import StructuredData from '@/components/StructuredData';
import { buildMedicalClinicSchema, buildOrganizationSchema } from '@/lib/medicalSchema';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import { applyPageSeoOverride } from '@/lib/pageSeoOverrides';
import { loadPageSeoOverride } from '@/lib/pageSeoOverrides.server';

const Services = dynamic(() => import('@/components/Services'));
const Testimonials = dynamic(() => import('@/components/TestimonialsClient'));
const News = dynamic(() => import('@/components/NewsClient'));

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const override = await loadPageSeoOverride('nasze-centrum', locale);
    return generatePageMetadata(applyPageSeoOverride({
        title: 'About Art Medical Center – Our Clinic & Mission',
        description:
            'Discover Art Medical Center AMC in Szczecin, a plastic surgery and aesthetic medicine clinic founded by Dr. Artur Śliwiński with modern facilities and expert care.',
        canonical: '/nasze-centrum',
        keywords: [
            'Art Medical Center',
            'plastic surgery clinic Szczecin',
            'about AMC',
            'klinika chirurgii plastycznej',
        ],
        medical: {
            contentType: 'MedicalClinicPage',
        },
        locale,
    }, override));
}

const schemas = [buildMedicalClinicSchema(), buildOrganizationSchema()];

export default async function OurCenterPage() {
    const cspNonce = (await headers()).get('x-csp-nonce') ?? undefined;

    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <StructuredData data={schemas} nonce={cspNonce} testId="our-center" />
            <PageIntroBackground />
            <div className="mb-10">
                <OurCenterContent cspNonce={cspNonce} />
            </div>
            <Suspense fallback={<SectionSkeleton rows={4} />}>
                <Services />
            </Suspense>
            <Suspense fallback={<SectionSkeleton rows={4} />}>
                <Testimonials />
            </Suspense>
            <Suspense fallback={<SectionSkeleton rows={4} />}>
                <News />
            </Suspense>
        </div>
    );
}
