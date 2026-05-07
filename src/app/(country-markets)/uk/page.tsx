import type { Metadata } from 'next';
import { CountryHubAuthorityPage } from '../_shared/CountryHubAuthorityPage';
import { getLocationsByCountryFromDb } from '@/lib/geoAuthority';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return {
        title: 'Plastic Surgery Abroad from UK | Art Medical Center Poland',
        description: 'High-quality plastic surgery for UK patients. Fly to Berlin or Szczecin airport. English-speaking surgeons, EU-standard care, 50–70% savings.',
        alternates: { canonical: 'https://artmedicalcenter.com/uk' },
    };
}

export default async function UkPage() {
    const cities = await getLocationsByCountryFromDb('GB');
    return (
        <CountryHubAuthorityPage
            countrySlug="uk"
            countryName="United Kingdom"
            cities={cities}
        />
    );
}
