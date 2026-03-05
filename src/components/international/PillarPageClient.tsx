'use client';

import dynamic from 'next/dynamic';
import InternationalHero from './InternationalHero';
import WhyPolandSection from './WhyPolandSection';
import PatientJourneySection from './PatientJourneySection';
import AccommodationRecoverySection from './AccommodationRecoverySection';
import InternationalFAQSection from './InternationalFAQSection';
import { PILLAR_FAQS, CLINIC_INFO } from './internationalData';

const AIConcierge = dynamic(() => import('./AIConcierge'), { ssr: false });

export default function PillarPageClient() {
    return (
        <>
            <InternationalHero
                title="International Plastic Surgery in Poland"
                subtitle="Medical Excellence at Art Medical Center · Szczecin"
                description={`Experience world-class plastic surgery at ${CLINIC_INFO.name}, led by ${CLINIC_INFO.founder} with ${CLINIC_INFO.founderExperience}+ years of expertise. Save 50–70% compared to Western European prices while receiving EU-standard care in Szczecin — just 150 km from Berlin.`}
                badges={['EU Medical Standards', 'Board-Certified Surgeons', 'Multilingual Team']}
            />

            <WhyPolandSection />

            <PatientJourneySection />

            <AccommodationRecoverySection />

            <InternationalFAQSection faqs={PILLAR_FAQS} />

            <AIConcierge />
        </>
    );
}
