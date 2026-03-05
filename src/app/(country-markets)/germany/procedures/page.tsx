import type { Metadata } from 'next';
import { CountryMarketPage } from '../../_shared/CountryMarketPage';
import { buildCountryPageMetadata } from '@/lib/internationalMarkets';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return buildCountryPageMetadata({ marketSlug: 'germany', pageType: 'procedures' });
}

export default function GermanyProceduresPage() {
    return <CountryMarketPage marketSlug="germany" pageType="procedures" />;
}
