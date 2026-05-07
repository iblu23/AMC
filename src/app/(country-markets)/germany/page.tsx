import type { Metadata } from 'next';
import { CountryHubAuthorityPage } from '../_shared/CountryHubAuthorityPage';
import { getLocationsByCountryFromDb } from '@/lib/geoAuthority';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return {
        title: 'Plastic Surgery in Poland for Germans | Art Medical Center',
        description: 'Premium plastic surgery for patients from Germany. Szczecin is 150 km from Berlin. German-speaking staff, EU-standard care.',
        alternates: { canonical: 'https://artmedicalcenter.com/germany' },
    };
}

export default async function GermanyPage() {
    const cities = await getLocationsByCountryFromDb('DE');
    return (
        <CountryHubAuthorityPage
            countrySlug="germany"
            countryName="Germany"
            cities={cities}
        />
    );
}
