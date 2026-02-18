export function ClinicStructuredData({ locale }: { locale: string }) {
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'MedicalClinic',
        name: 'Art Medical Center',
        url: 'https://artmedicalcenter.pl',
        logo: 'https://artmedicalcenter.pl/favicon.png',
        image: 'https://artmedicalcenter.pl/images/brand/og-image.jpg',
        telephone: '+48918202020',
        email: 'amc@artmedicalcenter.eu',
        address: {
            '@type': 'PostalAddress',
            streetAddress: 'Mariana Langiewicza 28/U1',
            addressLocality: 'Szczecin',
            addressRegion: 'Zachodniopomorskie',
            postalCode: '70-263',
            addressCountry: 'PL',
        },
        geo: {
            '@type': 'GeoCoordinates',
            latitude: 53.42266851384889,
            longitude: 14.540602253328005,
        },
        openingHoursSpecification: [
            {
                '@type': 'OpeningHoursSpecification',
                dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
                opens: '08:00',
                closes: '18:00',
            },
            {
                '@type': 'OpeningHoursSpecification',
                dayOfWeek: ['Saturday'],
                opens: '09:00',
                closes: '14:00',
            },
        ],
        medicalSpecialty: ['PlasticSurgery', 'Dermatology'],
        availableService: [
            { '@type': 'MedicalProcedure', name: 'Medycyna Estetyczna' },
            { '@type': 'MedicalProcedure', name: 'Chirurgia Plastyczna' },
            { '@type': 'MedicalProcedure', name: 'Ginekologia Estetyczna' },
            { '@type': 'MedicalProcedure', name: 'Ortopedia' },
            { '@type': 'MedicalProcedure', name: 'Laryngologia' },
        ],
        priceRange: '$$$$',
        inLanguage: locale === 'pl' ? 'pl-PL' : locale === 'de' ? 'de-DE' : 'en-US',
    };

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
    );
}
