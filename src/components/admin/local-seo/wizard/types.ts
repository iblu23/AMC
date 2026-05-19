import type { InferSelectModel } from 'drizzle-orm';
import type { locations } from '@/db/schema';

// Local type definition for Location from schema
type Location = InferSelectModel<typeof locations>;

export type WizardStep = 'location' | 'doctor' | 'procedure' | 'schema';

export interface WizardDoctor {
    id: number;
    name: string;
    title: string;
    specialization?: string;
    imageUrl?: string;
    slug: string;
    bio?: string;
    seoKeywords?: string;
    totalSurgeries?: number | null;
}

export interface WizardProcedure {
    id: number;
    name: string;
    slug: string;
    description?: string;
    category?: string;
    duration?: string;
    recoveryTime?: string;
    imageUrl?: string;
    seoTitle?: string;
    seoDescription?: string;
    seoKeywords?: string;
}

export interface SchemaMarkupConfig {
    // Core Entity - LocalBusiness
    localBusiness: {
        name: string;
        description: string;
        telephone: string;
        email: string;
        streetAddress: string;
        addressLocality: string;
        addressRegion: string;
        postalCode: string;
        addressCountry: string;
        latitude: number;
        longitude: number;
        openingHours: Array<{
            dayOfWeek: string[];
            opens: string;
            closes: string;
        }>;
        priceRange: string;
    };
    
    // Global Entity - Organization
    organization: {
        name: string;
        url: string;
        logo: string;
        sameAs: string[];
    };
    
    // WebSite
    website: {
        name: string;
        url: string;
        searchUrl: string;
    };
    
    // Service
    service: {
        name: string;
        description: string;
        provider: string; // @id reference to LocalBusiness
        areaServed: string;
        serviceType: string;
    };
    
    // FAQ
    faq: {
        enabled: boolean;
        items: Array<{
            question: string;
            answer: string;
        }>;
    };
    
    // Breadcrumb
    breadcrumb: {
        enabled: boolean;
        items: Array<{
            name: string;
            url: string;
        }>;
    };
    
    // Reviews
    reviews: {
        enabled: boolean;
        ratingValue: number;
        reviewCount: number;
        bestRating: number;
        worstRating: number;
    };
    
    // Custom @id references
    entityIds: {
        business: string;
        organization: string;
        website: string;
        service: string;
        physician: string;
        procedure: string;
        faq: string;
        breadcrumb: string;
    };
}

export interface UrlConfig {
    locationSlug: string;
    doctorSlug: string;
    procedureSlug: string;
    customPath?: string;
    autoGenerate: boolean;
}

export interface WizardState {
    step: WizardStep;
    location: Location | null;
    doctor: WizardDoctor | null;
    procedure: WizardProcedure | null;
    schemaConfig: SchemaMarkupConfig;
    urlConfig: UrlConfig;
    generatedSlug: string;
    finalUrl: string;
}

export interface CreateLandingPageResult {
    success: boolean;
    landingPageId?: number;
    url?: string;
    error?: string;
}

export const DEFAULT_SCHEMA_CONFIG: Partial<SchemaMarkupConfig> = {
    localBusiness: {
        name: 'Art Medical Center',
        description: 'Premium aesthetic medicine and plastic surgery clinic in Szczecin, Poland. Serving international patients with world-class care.',
        telephone: '+48 91 820 20 20',
        email: 'kontakt@artmedicalcenter.pl',
        streetAddress: 'al. Wojska Polskiego 116',
        addressLocality: 'Szczecin',
        addressRegion: 'West Pomeranian Voivodeship',
        postalCode: '70-481',
        addressCountry: 'PL',
        latitude: 53.4285,
        longitude: 14.5528,
        openingHours: [
            {
                dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
                opens: '09:00',
                closes: '19:00',
            },
        ],
        priceRange: '€€€',
    },
    organization: {
        name: 'Art Medical Center',
        url: 'https://artmedicalcenter.pl',
        logo: 'https://artmedicalcenter.pl/logo.png',
        sameAs: [
            'https://www.facebook.com/artmedicalcenter',
            'https://www.instagram.com/artmedicalcenter',
            'https://www.linkedin.com/company/art-medical-center',
        ],
    },
    website: {
        name: 'Art Medical Center',
        url: 'https://artmedicalcenter.pl',
        searchUrl: 'https://artmedicalcenter.pl/search?q={search_term_string}',
    },
    entityIds: {
        business: '#business',
        organization: '#organization',
        website: '#website',
        service: '#service',
        physician: '#physician',
        procedure: '#procedure',
        faq: '#faq',
        breadcrumb: '#breadcrumb',
    },
    faq: {
        enabled: true,
        items: [],
    },
    breadcrumb: {
        enabled: true,
        items: [],
    },
    reviews: {
        enabled: true,
        ratingValue: 4.8,
        reviewCount: 127,
        bestRating: 5,
        worstRating: 1,
    },
};
