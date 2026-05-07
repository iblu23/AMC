import type { Metadata } from 'next';
import { CountryHubAuthorityPage } from '../_shared/CountryHubAuthorityPage';
import { getLocationsByCountryFromDb } from '@/lib/geoAuthority';

export const revalidate = 1800;

export async function generateMetadata(): Promise<Metadata> {
    return {
        title: 'Luxury Plastic Surgery Poland | Art Medical Center Szczecin',
        description: 'Board-certified plastic surgeons in Szczecin, Poland. Personalised care, EU-standard operating theatres, consultations in Polish.',
        alternates: { canonical: 'https://artmedicalcenter.com/poland' },
    };
}

export default async function PolandPage() {
    const cities = await getLocationsByCountryFromDb('PL');
    return (
        <CountryHubAuthorityPage
            countrySlug="poland"
            countryName="Poland"
            cities={cities}
        />
    );
}
