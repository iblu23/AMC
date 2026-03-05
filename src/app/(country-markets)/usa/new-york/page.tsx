import type { Metadata } from 'next';
import { CityAuthorityPage } from '../../_shared/CityAuthorityPage';
import { buildCityPageMetadata, getCityConfig } from '@/lib/geoAuthority';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    const city = getCityConfig('usa', 'new-york');
    if (!city) {
        return {};
    }

    return buildCityPageMetadata(city);
}

export default function NewYorkMarketPage() {
    return <CityAuthorityPage country="usa" city="new-york" />;
}
