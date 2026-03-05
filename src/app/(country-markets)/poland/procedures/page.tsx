import type { Metadata } from 'next';
import { CountryMarketPage } from '../../_shared/CountryMarketPage';
import { buildCountryPageMetadata } from '@/lib/internationalMarkets';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return buildCountryPageMetadata({ marketSlug: 'poland', pageType: 'procedures' });
}

export default function PolandProceduresPage() {
    return <CountryMarketPage marketSlug="poland" pageType="procedures" />;
}
