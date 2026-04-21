'use client';

import SectionIntroBackground from '@/components/SectionIntroBackground';
import SectionIntroPanel from '@/components/SectionIntroPanel';

type TranslateFn = (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;

type PriceListIntroSectionProps = {
    t: TranslateFn;
    initialSectionBackgroundUrl?: string | null;
};

export function PriceListIntroSection({
    t,
    initialSectionBackgroundUrl = null,
}: PriceListIntroSectionProps) {
    return (
        <section data-bp="pricing-intro" className="relative pt-12 pb-16 overflow-visible bg-transparent">
            <SectionIntroBackground
                pageKey="price-list"
                initialBackgroundUrl={initialSectionBackgroundUrl}
            />
            <SectionIntroPanel
                title={t('pricing.title', 'Price List')}
                highlight={t('pricing.titleHighlight', 'Treatments')}
                headingColor="rgb(119, 82, 98)"
            />
        </section>
    );
}
