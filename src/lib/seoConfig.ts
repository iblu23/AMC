/**
 * @deprecated Import from '@/domains/seo' instead.
 * This file re-exports from the SEO domain module for backward compatibility.
 */
export {
    LOCALE_MAP,
    SUPPORTED_LANGUAGES,
    DEFAULT_LANGUAGE,
    LOCALE_SITE_URLS,
    X_DEFAULT_SITE_URL,
    ALL_SITE_ORIGINS,
    getSiteUrlForLocale,
    ROUTE_LABELS,
    DOCTORS,
    PROCEDURES,
    SEO_CONFIG,
    buildCanonicalUrl,
    buildImageUrl,
    getProcedureBySlug,
    getDoctorBySlug,
    getProceduresByCategory,
} from '@/domains/seo/services/seoConfig';
export type {
    ClinicAddress,
    GeoCoordinates,
    OpeningHours,
    DoctorProfile,
    ProcedureDefinition,
    ProcedureCategory,
    SocialLink,
    SEOConfig,
} from '@/domains/seo/services/seoConfig';
