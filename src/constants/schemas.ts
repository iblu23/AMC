/**
 * Clinic Schema Constants — Art Medical Center AMC
 *
 * Pre-built JSON-LD schema for the clinic entity, used by the SEO system.
 * This is the corrected version with accurate address, phone, and coordinates
 * matching the official clinic information.
 *
 * @deprecated — Prefer using `buildMedicalClinicSchema()` from `@/lib/medicalSchema.ts`
 * which dynamically builds from `seoConfig.ts`. This file is kept for backward
 * compatibility with existing components.
 */

export const medicalClinicSchema = {
    '@context': 'https://schema.org',
    '@type': 'MedicalClinic',
    name: 'ART MEDICAL CENTER AMC',
    alternateName: 'Art Medical Center AMC',
    description:
        'Board-certified plastic surgery and aesthetic medicine clinic in Szczecin, Poland. Rhinoplasty, breast augmentation, liposuction, facelift, and more. International patients welcome.',
    url: 'https://artmedicalcenter-vision.vercel.app',
    telephone: '+48797702401',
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
        latitude: '53.42266851384889',
        longitude: '14.540602253328005',
    },
    openingHoursSpecification: [
        {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            opens: '10:00',
            closes: '17:00',
        },
    ],
    priceRange: '$100 - $25000',
    medicalSpecialty: [
        'Plastic Surgery',
        'Reconstructive Surgery',
        'Aesthetic Medicine',
        'General Surgery',
        'Gynecology',
        'Laryngology',
        'Orthopedics',
    ],
    image: 'https://artmedicalcenter-vision.vercel.app/images/brand/clinic-exterior.jpg',
    logo: 'https://artmedicalcenter-vision.vercel.app/images/logo/logo.png',
    sameAs: [
        'https://www.facebook.com/AmcArtMedicalCenter',
        'https://www.instagram.com/amcartmedicalcenter',
    ],
    founder: {
        '@type': 'Person',
        name: 'dr n. med. Artur Śliwiński',
        jobTitle: 'Specialist in Plastic, Reconstructive and Aesthetic Surgery',
    },
    foundingDate: '2013',
    paymentAccepted: ['Cash', 'Credit Card', 'Debit Card', 'Bank Transfer'],
    currenciesAccepted: 'PLN, EUR',
    hasMap: 'https://maps.app.goo.gl/V5FgDxJNRsyiVxZk8',
};
