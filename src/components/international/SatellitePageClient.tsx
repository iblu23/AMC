'use client';

import InternationalHero from './InternationalHero';
import WhyPolandSection from './WhyPolandSection';
import PricingComparison from './PricingComparison';
import PatientJourneySection from './PatientJourneySection';
import AccommodationRecoverySection from './AccommodationRecoverySection';
import InternationalFAQSection from './InternationalFAQSection';
import InternationalGalleryGridCarousel from './InternationalGalleryGridCarousel';
import { COUNTRY_CONFIG, CLINIC_INFO, type CountryCode } from './internationalData';
import { CostComparisonWidget } from '@/components/medical-travel/CostComparisonWidget';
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

            <section className="relative py-10 md:py-12 overflow-hidden bg-transparent">
                <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
                    <CostComparisonWidget forceRender defaultProcedureType="rhinoplasty" />
                </div>
            </section>

            <InternationalGalleryGridCarousel country={country} />

            <WhyPolandSection targetCountry={config.name} savingsRange={config.savingsRange} />

            <PricingComparison country={country} livePricingRows={internationalShowcasePricing} />

            <PatientJourneySection />

            <AccommodationRecoverySection />

            <InternationalFAQSection faqs={config.faqs} />
        </>
    );
}
