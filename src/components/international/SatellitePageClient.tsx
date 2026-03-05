'use client';

import dynamic from 'next/dynamic';
import InternationalHero from './InternationalHero';
import WhyPolandSection from './WhyPolandSection';
import PricingComparison from './PricingComparison';
import PatientJourneySection from './PatientJourneySection';
import AccommodationRecoverySection from './AccommodationRecoverySection';
import InternationalFAQSection from './InternationalFAQSection';
import { COUNTRY_CONFIG, CLINIC_INFO, type CountryCode } from './internationalData';

const AIConcierge = dynamic(() => import('./AIConcierge'), { ssr: false });

interface SatellitePageClientProps {
    country: CountryCode;
    title: string;
    subtitle: string;
    description: string;
}

export default function SatellitePageClient({
    country,
    title,
    subtitle,
    description,
}: SatellitePageClientProps) {
    const config = COUNTRY_CONFIG[country];

    return (
        <>
            <InternationalHero
                title={title}
                subtitle={subtitle}
                description={description}
                badges={[
                    'EU Medical Standards',
                    `Save ${config.savingsRange}`,
                    `${CLINIC_INFO.languages.join(', ')} Speaking Team`,
                ]}
                countryFlag={config.flagEmoji}
            />

            <WhyPolandSection targetCountry={config.name} savingsRange={config.savingsRange} />

            <PricingComparison country={country} />

            <PatientJourneySection />

            <AccommodationRecoverySection />

            <InternationalFAQSection faqs={config.faqs} />

            <AIConcierge />
        </>
    );
}
