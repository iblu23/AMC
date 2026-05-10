'use client';

import React from 'react';
import InternationalHero from './InternationalHero';
import InternationalGalleryGridCarousel from './InternationalGalleryGridCarousel';
import WhyPolandSection from './WhyPolandSection';
import PatientJourneySection from './PatientJourneySection';
import AccommodationRecoverySection from './AccommodationRecoverySection';
import InternationalFAQSection from './InternationalFAQSection';
import { PILLAR_FAQS, CLINIC_INFO } from './internationalData';
import { CostComparisonWidget } from '@/components/medical-travel/CostComparisonWidget';

export default function PillarPageClient() {
    return (
        <>
            <InternationalHero
                title="International Plastic Surgery in Poland"
                subtitle="Medical Excellence at Art Medical Center · Szczecin"
                description={`Experience world-class plastic surgery at ${CLINIC_INFO.name}, led by ${CLINIC_INFO.founder} with ${CLINIC_INFO.founderExperience}+ years of expertise. Save 50–70% compared to Western European prices while receiving EU-standard care in Szczecin — just 150 km from Berlin.`}
                badges={['EU Medical Standards', 'Board-Certified Surgeons', 'Multilingual Team']}
            />

            <section className="relative py-10 md:py-12 overflow-hidden bg-transparent">
                <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
                    <CostComparisonWidget forceRender defaultProcedureType="rhinoplasty" />
                </div>
            </section>

            <InternationalGalleryGridCarousel />

            <WhyPolandSection />

            <PatientJourneySection />

            <AccommodationRecoverySection />

            <InternationalFAQSection faqs={PILLAR_FAQS} />
        </>
    );
}
