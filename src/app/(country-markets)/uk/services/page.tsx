import type { Metadata } from 'next';
import { CountryMarketPage } from '../../_shared/CountryMarketPage';
import { buildCountryPageMetadata } from '@/lib/internationalMarkets';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return buildCountryPageMetadata({ marketSlug: 'uk', pageType: 'services' });
}

export default function UkServicesPage() {
    return <CountryMarketPage marketSlug="uk" pageType="services" />;
}
