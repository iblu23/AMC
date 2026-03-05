import type { Metadata } from 'next';
import { CountryHubAuthorityPage } from '../_shared/CountryHubAuthorityPage';
import { buildCountryHubMetadata } from '@/lib/geoAuthority';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return buildCountryHubMetadata('usa');
}

export default function UsaPage() {
    return <CountryHubAuthorityPage country="usa" />;
}
