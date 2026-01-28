import { Helmet } from 'react-helmet-async';

interface SEOProps {
    title: string;
    description: string;
    image?: string;
    type?: 'website' | 'article';
    schema?: object;
    canonical?: string;
}

export const SEO = ({
    title,
    description,
    image = '/images/brand/og-image.jpg',
    type = 'website',
    schema,
    canonical,
}: SEOProps) => {
    const siteUrl = 'https://artmedicalcenter.eu';
    const fullTitle = `${title} | Art Medical Center`;
    const currentUrl =
        canonical || (typeof window !== 'undefined' ? window.location.href : siteUrl);
    const imageUrl = image.startsWith('http') ? image : `${siteUrl}${image}`;

    return (
        <Helmet>
            {/* Primary Meta Tags */}
            <title>{fullTitle}</title>
            <meta name="title" content={fullTitle} />
            <meta name="description" content={description} />

            {/* Open Graph / Facebook */}
            <meta property="og:type" content={type} />
            <meta property="og:url" content={currentUrl} />
            <meta property="og:title" content={fullTitle} />
            <meta property="og:description" content={description} />
            <meta property="og:image" content={imageUrl} />
            <meta property="og:site_name" content="Art Medical Center" />
            <meta property="og:locale" content="pl_PL" />

            {/* Twitter */}
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:url" content={currentUrl} />
            <meta name="twitter:title" content={fullTitle} />
            <meta name="twitter:description" content={description} />
            <meta name="twitter:image" content={imageUrl} />

            {/* Canonical URL */}
            <link rel="canonical" href={currentUrl} />

            {/* JSON-LD Structured Data */}
            {schema && <script type="application/ld+json">{JSON.stringify(schema)}</script>}
        </Helmet>
    );
};

// Medical clinic structured data schema
export const medicalClinicSchema = {
    '@context': 'https://schema.org',
    '@type': 'MedicalClinic',
    name: 'Art Medical Center',
    alternateName: 'AMC Art Medical Center',
    description:
        'Nowoczesna klinika medycyny estetycznej i chirurgii plastycznej w Szczecinie. Oferujemy profesjonalne zabiegi z zakresu medycyny estetycznej, chirurgii plastycznej, laryngologii i ortopedii.',
    url: 'https://artmedicalcenter.eu',
    telephone: '+48-91-484-7788',
    email: 'kontakt@artmedicalcenter.eu',
    address: {
        '@type': 'PostalAddress',
        streetAddress: 'al. Wojska Polskiego 67',
        addressLocality: 'Szczecin',
        addressRegion: 'Zachodniopomorskie',
        postalCode: '70-482',
        addressCountry: 'PL',
    },
    geo: {
        '@type': 'GeoCoordinates',
        latitude: '53.4285',
        longitude: '14.5528',
    },
    openingHoursSpecification: [
        {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            opens: '09:00',
            closes: '20:00',
        },
        {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: 'Saturday',
            opens: '10:00',
            closes: '15:00',
        },
    ],
    priceRange: '$$-$$$',
    medicalSpecialty: [
        'Plastic Surgery',
        'Aesthetic Medicine',
        'General Surgery',
        'Laryngology',
        'Orthopedics',
    ],
    image: 'https://artmedicalcenter.eu/images/logo/logo.png',
    logo: 'https://artmedicalcenter.eu/images/logo/logo.png',
    sameAs: [
        'https://www.facebook.com/AmcArtMedicalCenter',
        'https://www.instagram.com/amcartmedicalcenter',
    ],
    founder: {
        '@type': 'Person',
        name: 'Dr. Artur Śliwiński',
        jobTitle: 'Consultant in Plastic and Reconstructive Surgery',
    },
    paymentAccepted: ['Cash', 'Credit Card', 'Debit Card', 'Bank Transfer'],
    currenciesAccepted: 'PLN',
    hasMap: 'https://maps.google.com/?q=Art+Medical+Center+Szczecin+al.+Wojska+Polskiego+67',
};
