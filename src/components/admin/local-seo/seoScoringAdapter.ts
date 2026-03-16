import { buildSeoSentinelReport, validateSchemaIdentityGeo } from '@/lib/seoSentinel';

export function getSchemaTypesForEntity(entityType: string): string[] {
    const normalized = entityType.toLowerCase();
    if (normalized === 'procedure') return ['MedicalProcedure'];
    if (normalized === 'staff') return ['Person'];
    if (normalized === 'news') return ['NewsArticle'];
    return ['MedicalBusiness'];
}

export function validateLocalSeoSchema(schemaMarkup: unknown) {
    return validateSchemaIdentityGeo(schemaMarkup);
}

interface BuildHreflangSnippetInput {
    entityType: string;
    titleVariant: string;
    descriptionVariant: string;
    canonicalUrl: string;
    isPublished: boolean;
    entityName?: string;
    entitySlug?: string;
    schemaMarkup?: unknown;
}

export function buildLocalSeoHreflangSnippet(input: BuildHreflangSnippetInput): string {
    const report = buildSeoSentinelReport({
        profile: 'local-seo',
        isDraft: !input.isPublished,
        metaTitle: input.titleVariant,
        metaDescription: input.descriptionVariant,
        h1: input.titleVariant.trim() || input.entityName || '',
        slug: input.entitySlug || '',
        canonicalUrl: input.canonicalUrl,
        schemaMarkup: input.schemaMarkup,
        schemaExpectedTypes: getSchemaTypesForEntity(input.entityType),
        requireSchema: true,
        locales: ['pl', 'en', 'de'],
    });

    return report.hreflangSnippet;
}
