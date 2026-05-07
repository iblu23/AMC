import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CityAuthorityPage } from '../../_shared/CityAuthorityPage';
import { getLocationBySlugFromDb, buildLocationMetadata } from '@/lib/geoAuthority';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    const location = await getLocationBySlugFromDb('los-angeles');
    if (!location) return {};
    return buildLocationMetadata(location);
}

export default async function LosAngelesMarketPage() {
    const location = await getLocationBySlugFromDb('los-angeles');
    if (!location) notFound();
    return <CityAuthorityPage location={location} countrySlug="usa" />;
}
