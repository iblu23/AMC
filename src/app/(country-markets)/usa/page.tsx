import type { Metadata } from 'next';
import { CountryHubAuthorityPage } from '../_shared/CountryHubAuthorityPage';
import { getLocationsByCountryFromDb } from '@/lib/geoAuthority';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return {
        title: 'Plastic Surgery in Europe for Americans | Art Medical Center Poland',
        description: 'US patients save 60–75% on plastic surgery in Poland. Fly to Berlin and transfer to Szczecin. English-speaking board-certified surgeons.',
        alternates: { canonical: 'https://artmedicalcenter.com/usa' },
    };
}

export default async function UsaPage() {
    const cities = await getLocationsByCountryFromDb('US');
    return (
        <CountryHubAuthorityPage
            countrySlug="usa"
            countryName="United States"
            cities={cities}
        />
    );
}
