import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CityAuthorityPage } from '../../_shared/CityAuthorityPage';
import { getLocationBySlugFromDb, buildLocationMetadata } from '@/lib/geoAuthority';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    const location = await getLocationBySlugFromDb('poznan');
    if (!location) return {};
    return buildLocationMetadata(location);
}

export default async function PoznanMarketPage() {
    const location = await getLocationBySlugFromDb('poznan');
    if (!location) notFound();
    return <CityAuthorityPage location={location} countrySlug="poland" />;
}
