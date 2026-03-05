import type { Metadata } from 'next';
import { CountryHubAuthorityPage } from '../_shared/CountryHubAuthorityPage';
import { buildCountryHubMetadata } from '@/lib/geoAuthority';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return buildCountryHubMetadata('poland');
}

export default function PolandPage() {
    return <CountryHubAuthorityPage country="poland" />;
}
