interface BreadcrumbItem {
    name: string;
    url: string;
}

interface SchemaOrg {
    '@type': string;
    '@context': string;
    [key: string]: unknown;
}

export const getOrganizationSchema = (): SchemaOrg => ({
    '@type': 'Organization',
    '@context': 'https://schema.org',
    name: 'Art Medical Center',
    url: 'https://artmedicalcenter-vision.vercel.app',
    logo: 'https://artmedicalcenter-vision.vercel.app/images/logo/logo.png',
    description:
        'Art Medical Center - Medycyna Estetyczna i Chirurgia Plastyczna w Szczecinie. Profesjonalne zabiegi estetyczne, chirurgia plastyczna, laryngologia i ortopedia.',
    address: {
        '@type': 'PostalAddress',
        streetAddress: 'ul. Przykładowa 1',
        addressLocality: 'Szczecin',
        postalCode: '70-000',
        addressCountry: 'PL',
    },
    contactPoint: {
        '@type': 'ContactPoint',
        telephone: '+48-91-XXX-XX-XX',
        contactType: 'customer service',
        availableLanguage: ['Polish', 'English', 'German'],
    },
    sameAs: [
        'https://www.facebook.com/artmedicalcenter',
        'https://www.instagram.com/artmedicalcenter',
    ],
});

export const getMedicalBusinessSchema = (): SchemaOrg => ({
    '@type': 'MedicalBusiness',
    '@context': 'https://schema.org',
    name: 'Art Medical Center',
    image: 'https://artmedicalcenter-vision.vercel.app/images/logo/logo.png',
    '@id': 'https://artmedicalcenter-vision.vercel.app',
    url: 'https://artmedicalcenter-vision.vercel.app',
    telephone: '+48-91-XXX-XX-XX',
    priceRange: '$$',
    address: {
        '@type': 'PostalAddress',
        streetAddress: 'ul. Przykładowa 1',
        addressLocality: 'Szczecin',
        postalCode: '70-000',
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
            opens: '09:00',
            closes: '18:00',
        },
    ],
    medicalSpecialty: ['Plastic Surgery', 'Aesthetic Medicine', 'Dermatology'],
});

export const getWebSiteSchema = (): SchemaOrg => ({
    '@type': 'WebSite',
    '@context': 'https://schema.org',
    name: 'Art Medical Center',
    url: 'https://artmedicalcenter-vision.vercel.app',
    potentialAction: {
        '@type': 'SearchAction',
        target: {
            '@type': 'EntryPoint',
            urlTemplate: 'https://artmedicalcenter-vision.vercel.app/search?q={search_term_string}',
        },
        'query-input': 'required name=search_term_string',
    },
});

export const getBreadcrumbSchema = (items: BreadcrumbItem[]): SchemaOrg => ({
    '@type': 'BreadcrumbList',
    '@context': 'https://schema.org',
    itemListElement: items.map((item: BreadcrumbItem, index: number) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: item.url,
    })),
});

export const injectStructuredData = (data: SchemaOrg): (() => void) => {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify(data);
    document.head.appendChild(script);
    return () => {
        document.head.removeChild(script);
    };
};
