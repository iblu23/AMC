export const SUPPORTED_LANGS = ['pl', 'en', 'de'] as const;
export type SupportedLang = (typeof SUPPORTED_LANGS)[number];
export const SUPPORTED_LOCALES = ['pl-PL', 'en-GB', 'en-US', 'de-DE'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const SEO_SLUG_FIELDS = new Set([
    'name',
    'title',
    'category',
    'subcategory',
    'slug',
    'meta_title',
]);

export const LANG_NAMES: Record<SupportedLang, string> = {
    pl: 'Polish',
    en: 'English',
    de: 'German',
};

export const TRANSLATABLE_FIELDS: Record<string, string[]> = {
    staff: [
        'name',
        'title',
        'specialization',
        'specialties',
        'top_skills',
        'achievements',
        'patient_style',
        'groups_clubs',
        'best_procedures',
        'bio',
    ],
    // Modern procedure surface only — legacy editorial fields
    // (`detailed_description`, `requirements`, `preparations`, `adverse_events`,
    //  `procedure_duration_display`) are intentionally excluded so the auto-translate
    // pipeline and admin Translations panel stop offering / writing translations
    // for content that no longer drives the patient-facing modal. Modern copy
    // lives in `about_procedure`, `indications`, `effects`, `procedure_course`,
    // `preparation_for_procedure`, `convalescence`, plus `sec__*` structured
    // sections (allowed via the regex in route handlers).
    procedures: [
        'name',
        'description',
        'about_procedure',
        'indications',
        'effects',
        'procedure_course',
        'preparation_for_procedure',
        'convalescence',
        'contraindications',
        'category',
        'subcategory',
        'price_text',
        'seo_title',
        'seo_description',
    ],
    news: ['title', 'excerpt', 'content'],
    services: ['name', 'description', 'category'],
    procedure_steps: ['title', 'instructions'],
    gallery_sections: ['title', 'description'],
    // `seo_title` and `seo_description` are stored flat in content_translations and
    // merged back into `seo_metadata.seoTitle` / `seo_metadata.metaDescription` at
    // read time by the /api/patient-content GET handler.
    patient_content: ['title', 'summary', 'content', 'seo_title', 'seo_description'],
    price_catalog_entries: [
        'name',
        'category',
        'subcategory',
        'short_description',
        'description',
        'price_text',
        'price_includes',
        'additional_cost_note',
        'additional_cost_labels',
    ],
    content_locations: ['title_variant', 'description_variant', 'content_variant'],
};
