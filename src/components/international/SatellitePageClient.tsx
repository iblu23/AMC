'use client';

import InternationalHero from './InternationalHero';
import WhyPolandSection from './WhyPolandSection';
import PricingComparison from './PricingComparison';
import PatientJourneySection from './PatientJourneySection';
import AccommodationRecoverySection from './AccommodationRecoverySection';
import InternationalFAQSection from './InternationalFAQSection';
import InternationalGalleryGridCarousel from './InternationalGalleryGridCarousel';
import { COUNTRY_CONFIG, CLINIC_INFO, type CountryCode } from './internationalData';
import type { InternationalShowcasePricingRow } from './internationalPricingShowcase.types';

interface SatellitePageClientProps {
    country: CountryCode;
    title: string;
    subtitle: string;
    description: string;
    internationalShowcasePricing?: InternationalShowcasePricingRow[] | null;
}

export default function SatellitePageClient({
    country,
    title,
    subtitle,
    description,
    internationalShowcasePricing = null,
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

            <InternationalGalleryGridCarousel country={country} />

            <WhyPolandSection targetCountry={config.name} savingsRange={config.savingsRange} />

            <PricingComparison country={country} livePricingRows={internationalShowcasePricing} />

            <PatientJourneySection />

            <AccommodationRecoverySection />

            <InternationalFAQSection faqs={config.faqs} />
        </>
    );
}
