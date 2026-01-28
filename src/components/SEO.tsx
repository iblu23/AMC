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
  canonical
}: SEOProps) => {
  const siteUrl = 'https://artmedicalcenter.pl';
  const fullTitle = `${title} | Art Medical Center`;
  const currentUrl = canonical || window.location.href;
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
      {schema && (
        <script type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      )}
    </Helmet>
  );
};

// Default schema for the medical clinic
// TODO: Replace placeholder values with actual clinic information
export const medicalClinicSchema = {
  "@context": "https://schema.org",
  "@type": "MedicalClinic",
  "name": "Art Medical Center",
  "alternateName": "AMC Art Medical Center",
  "description": "Nowoczesna klinika medycyny estetycznej i chirurgii plastycznej w Szczecinie. Oferujemy profesjonalne zabiegi z zakresu medycyny estetycznej, chirurgii plastycznej, laryngologii i ortopedii.",
  "url": "https://artmedicalcenter.pl",
  "telephone": "+48-91-XXX-XX-XX", // TODO: Replace with actual phone number
  "email": "kontakt@artmedicalcenter.pl", // TODO: Replace with actual email
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "ul. Przykładowa 1", // TODO: Replace with actual street address
    "addressLocality": "Szczecin",
    "addressRegion": "Zachodniopomorskie",
    "postalCode": "70-000", // TODO: Replace with actual postal code
    "addressCountry": "PL"
  },
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": "53.4285", // TODO: Replace with actual latitude
    "longitude": "14.5528" // TODO: Replace with actual longitude
  },
  "openingHoursSpecification": [
    {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      "opens": "09:00",
      "closes": "20:00"
    },
    {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": "Saturday",
      "opens": "10:00",
      "closes": "15:00"
    }
  ],
  "priceRange": "$$-$$$",
  "medicalSpecialty": [
    "Plastic Surgery",
    "Aesthetic Medicine",
    "General Surgery",
    "Laryngology",
    "Orthopedics"
  ],
  "image": "https://artmedicalcenter.pl/images/brand/clinic-photo.jpg", // TODO: Add actual clinic photo
  "logo": "https://artmedicalcenter.pl/images/brand/logo.png",
  "sameAs": [
    "https://www.facebook.com/AmcArtMedicalCenter",
    "https://www.instagram.com/amcartmedicalcenter"
  ],
  "founder": {
    "@type": "Person",
    "name": "Dr. Artur Śliwiński",
    "jobTitle": "Consultant in Plastic and Reconstructive Surgery"
  },
  "paymentAccepted": ["Cash", "Credit Card", "Debit Card", "Bank Transfer"],
  "currenciesAccepted": "PLN",
  "hasMap": "https://maps.google.com/?q=Art+Medical+Center+Szczecin", // TODO: Replace with actual Google Maps link
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.8", // TODO: Replace with actual rating if available
    "reviewCount": "50" // TODO: Replace with actual review count if available
  }
};
