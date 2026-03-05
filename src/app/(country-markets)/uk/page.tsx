import type { Metadata } from 'next';
import { CountryHubAuthorityPage } from '../_shared/CountryHubAuthorityPage';
import { buildCountryHubMetadata } from '@/lib/geoAuthority';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return buildCountryHubMetadata('uk');
}

export default function UkPage() {
    return <CountryHubAuthorityPage country="uk" />;
}
