export function ClinicStructuredData({ locale }: { locale: string }) {
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'MedicalClinic',
        name: 'Art Medical Center',
        url: 'https://artmedicalcenter.pl',
        logo: 'https://artmedicalcenter.pl/favicon.png',
        image: 'https://artmedicalcenter.pl/images/brand/og-image.jpg',
        telephone: '+48-91-XXX-XX-XX',
        email: 'kontakt@artmedicalcenter.pl',
        address: {
            '@type': 'PostalAddress',
            addressLocality: 'Szczecin',
            addressRegion: 'Zachodniopomorskie',
            addressCountry: 'PL',
        },
        geo: {
            '@type': 'GeoCoordinates',
            latitude: 53.4285,
            longitude: 14.5528,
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
