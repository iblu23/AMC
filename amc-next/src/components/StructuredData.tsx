interface StructuredDataProps {
    locale: string;
    services?: Record<string, string>;
    doctor?: { name: string; jobTitle: string; description: string };
}

const SERVICE_KEYS = [
    'aestheticMedicine',
    'plasticSurgery',
    'aestheticGynecology',
    'orthopedics',
    'laryngology',
    'generalSurgery',
] as const;

const DEFAULT_SERVICES: Record<string, Record<string, string>> = {
    pl: {
        aestheticMedicine: 'Medycyna Estetyczna',
        plasticSurgery: 'Chirurgia Plastyczna',
        aestheticGynecology: 'Ginekologia Estetyczna',
        orthopedics: 'Ortopedia',
        laryngology: 'Laryngologia',
        generalSurgery: 'Chirurgia Ogólna',
    },
    de: {
        aestheticMedicine: 'Ästhetische Medizin',
        plasticSurgery: 'Plastische Chirurgie',
        aestheticGynecology: 'Ästhetische Gynäkologie',
        orthopedics: 'Orthopädie',
        laryngology: 'Laryngologie',
        generalSurgery: 'Allgemeinchirurgie',
    },
    en: {
        aestheticMedicine: 'Aesthetic Medicine',
        plasticSurgery: 'Plastic Surgery',
        aestheticGynecology: 'Aesthetic Gynecology',
        orthopedics: 'Orthopedics',
        laryngology: 'Laryngology',
        generalSurgery: 'General Surgery',
    },
};

const DEFAULT_DOCTOR: Record<string, { name: string; jobTitle: string; description: string }> = {
    pl: {
        name: 'dr n. med. Artur Śliwiński',
        jobTitle: 'Specjalista Chirurgii Plastycznej, Rekonstrukcyjnej i Estetycznej',
        description:
            'Dr Artur Śliwiński — certyfikowany chirurg plastyczny z ponad 30-letnim doświadczeniem. Założyciel Art Medical Center w Szczecinie.',
    },
    de: {
        name: 'Dr. med. Artur Śliwiński',
        jobTitle: 'Facharzt für Plastische, Rekonstruktive und Ästhetische Chirurgie',
        description:
            'Dr. Artur Śliwiński — zertifizierter plastischer Chirurg mit über 30 Jahren Erfahrung. Gründer des Art Medical Center in Stettin.',
    },
    en: {
        name: 'Artur Śliwiński, MD, PhD',
        jobTitle: 'Specialist in Plastic, Reconstructive and Aesthetic Surgery',
        description:
            'Dr. Artur Śliwiński — board-certified plastic surgeon with over 30 years of experience. Founder of Art Medical Center in Szczecin, Poland.',
    },
};

export function ClinicStructuredData({ locale, services, doctor }: StructuredDataProps) {
    const svc = services || DEFAULT_SERVICES[locale] || DEFAULT_SERVICES.en;
    const doc = doctor || DEFAULT_DOCTOR[locale] || DEFAULT_DOCTOR.en;
    const cityName = locale === 'de' ? 'Stettin' : 'Szczecin';
    const langTag = locale === 'pl' ? 'pl-PL' : locale === 'de' ? 'de-DE' : 'en-US';

    const clinicSchema = {
        '@context': 'https://schema.org',
        '@type': 'MedicalClinic',
        '@id': 'https://artmedicalcenter.pl/#clinic',
        name: 'Art Medical Center',
        url: 'https://artmedicalcenter.pl',
        logo: 'https://artmedicalcenter.pl/favicon.png',
        image: 'https://artmedicalcenter.pl/images/brand/og-image.jpg',
        telephone: '+48918202020',
        email: 'amc@artmedicalcenter.eu',
        address: {
            '@type': 'PostalAddress',
            streetAddress: 'Mariana Langiewicza 28/U1',
            addressLocality: cityName,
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
        availableService: SERVICE_KEYS.map((key) => ({
            '@type': 'MedicalProcedure',
            name: svc[key] || key,
        })),
        priceRange: '$$$$',
        inLanguage: langTag,
        sameAs: [
            'https://www.facebook.com/AmcArtMedicalCenter',
            'https://www.instagram.com/amcartmedicalcenter',
        ],
    };

    const physicianSchema = {
        '@context': 'https://schema.org',
        '@type': 'Physician',
        '@id': 'https://artmedicalcenter.pl/#doctor',
        name: doc.name,
        jobTitle: doc.jobTitle,
        description: doc.description,
        image: 'https://artmedicalcenter.pl/images/brand/og-image.jpg',
        telephone: '+48918202020',
        email: 'amc@artmedicalcenter.eu',
        url: `https://artmedicalcenter.pl/${locale}/zespol`,
        worksFor: { '@id': 'https://artmedicalcenter.pl/#clinic' },
        medicalSpecialty: ['PlasticSurgery'],
        memberOf: [
            { '@type': 'Organization', name: 'ISAPS' },
            { '@type': 'Organization', name: 'IPRAS' },
            { '@type': 'Organization', name: 'EACS' },
        ],
        inLanguage: langTag,
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(clinicSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(physicianSchema) }}
            />
        </>
    );
}
