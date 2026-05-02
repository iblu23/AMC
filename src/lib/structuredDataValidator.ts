/**
 * Structured-data (schema.org JSON-LD) validation utilities.
 * Validates schema markup per page, detects missing required properties,
 * and groups errors by page.
 */

import { query } from '@/db/drizzle';

export type SchemaErrorSeverity = 'error' | 'warning' | 'info';

export interface SchemaValidationIssue {
    pageKey: string;
    pageUrl: string;
    schemaType: string;
    field: string;
    message: string;
    severity: SchemaErrorSeverity;
}

export interface SchemaPageSummary {
    pageKey: string;
    pageUrl: string;
    schemaTypes: string[];
    errorCount: number;
    warningCount: number;
    valid: boolean;
}

export interface StructuredDataAuditResult {
    totalPages: number;
    pagesWithSchema: number;
    pagesWithErrors: number;
    issues: SchemaValidationIssue[];
    pages: SchemaPageSummary[];
    auditedAt: string;
}

/** Required properties per schema type (subset of schema.org). */
const REQUIRED_PROPERTIES: Record<string, string[]> = {
    Organization: ['name', 'url'],
    MedicalClinic: ['name', 'url', 'address'],
    MedicalBusiness: ['name', 'url'],
    LocalBusiness: ['name', 'url', 'address'],
    MedicalProcedure: ['name', 'procedureType'],
    Product: ['name'],
    Service: ['name', 'provider'],
    FAQPage: ['mainEntity'],
    BreadcrumbList: ['itemListElement'],
    WebPage: ['name'],
    Article: ['headline', 'author'],
    Person: ['name'],
    ImageObject: ['url'],
    VideoObject: ['name', 'uploadDate'],
};

/** Recommended (non-required) properties. */
const RECOMMENDED_PROPERTIES: Record<string, string[]> = {
    Organization: ['logo', 'contactPoint', 'sameAs'],
    MedicalClinic: ['medicalSpecialty', 'openingHours', 'telephone', 'geo'],
    MedicalProcedure: ['description', 'howPerformed', 'preparation'],
    Product: ['description', 'image', 'offers'],
    FAQPage: [],
    BreadcrumbList: [],
    Article: ['datePublished', 'image', 'publisher'],
};

/**
 * Validate a single JSON-LD object against schema.org rules.
 */
function validateJsonLd(
    json: Record<string, unknown>,
    pageKey: string,
    pageUrl: string
): SchemaValidationIssue[] {
    const issues: SchemaValidationIssue[] = [];
    const schemaType = extractSchemaType(json);

    if (!schemaType) {
        issues.push({
            pageKey,
            pageUrl,
            schemaType: 'unknown',
            field: '@type',
            message: 'Missing @type property in JSON-LD object.',
            severity: 'error',
        });
        return issues;
    }

    // Check required properties
    const required = REQUIRED_PROPERTIES[schemaType] ?? [];
    for (const prop of required) {
        if (!json[prop] && json[prop] !== 0 && json[prop] !== false) {
            issues.push({
                pageKey,
                pageUrl,
                schemaType,
                field: prop,
                message: `Required property "${prop}" is missing for ${schemaType}.`,
                severity: 'error',
            });
        }
    }

    // Check recommended properties
    const recommended = RECOMMENDED_PROPERTIES[schemaType] ?? [];
    for (const prop of recommended) {
        if (!json[prop] && json[prop] !== 0 && json[prop] !== false) {
            issues.push({
                pageKey,
                pageUrl,
                schemaType,
                field: prop,
                message: `Recommended property "${prop}" is missing for ${schemaType}.`,
                severity: 'warning',
            });
        }
    }

    // Validate @context
    if (!json['@context']) {
        issues.push({
            pageKey,
            pageUrl,
            schemaType,
            field: '@context',
            message: 'Missing @context — should be "https://schema.org".',
            severity: 'error',
        });
    } else if (
        json['@context'] !== 'https://schema.org' &&
        json['@context'] !== 'http://schema.org'
    ) {
        issues.push({
            pageKey,
            pageUrl,
            schemaType,
            field: '@context',
            message: `Invalid @context "${String(json['@context'])}" — should be "https://schema.org".`,
            severity: 'warning',
        });
    }

    return issues;
}

function extractSchemaType(json: Record<string, unknown>): string | null {
    const type = json['@type'];
    if (typeof type === 'string') return type;
    if (Array.isArray(type) && typeof type[0] === 'string') return type[0];
    return null;
}

interface SeoOverrideRow {
    page_key: string;
    locale: string;
    json_ld: string | null;
}

/**
 * Builds a structured-data audit by scanning page_seo_overrides
 * and the global organization schema for validation errors.
 */
export async function buildStructuredDataAuditReport(): Promise<StructuredDataAuditResult> {
    const now = new Date().toISOString();
    const allIssues: SchemaValidationIssue[] = [];
    const pageMap = new Map<string, SchemaPageSummary>();

    // 1. Scan page_seo_overrides for JSON-LD
    const { rows } = await query<SeoOverrideRow>(
        `SELECT page_key, locale, json_ld
         FROM page_seo_overrides
         WHERE json_ld IS NOT NULL AND json_ld != ''
         ORDER BY page_key ASC, locale ASC`
    );

    for (const row of rows) {
        const pageKey = `${row.page_key}:${row.locale}`;
        const pageUrl = `/${row.locale}/${row.page_key}`;

        let parsed: unknown;
        try {
            parsed = JSON.parse(row.json_ld ?? '');
        } catch {
            allIssues.push({
                pageKey,
                pageUrl,
                schemaType: 'unknown',
                field: 'json_ld',
                message: 'JSON-LD is not valid JSON.',
                severity: 'error',
            });

            if (!pageMap.has(pageKey)) {
                pageMap.set(pageKey, {
                    pageKey,
                    pageUrl,
                    schemaTypes: [],
                    errorCount: 1,
                    warningCount: 0,
                    valid: false,
                });
            }
            continue;
        }

        const objects = Array.isArray(parsed) ? parsed : [parsed];
        const schemaTypes: string[] = [];

        for (const obj of objects) {
            if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
                const issues = validateJsonLd(
                    obj as Record<string, unknown>,
                    pageKey,
                    pageUrl
                );
                allIssues.push(...issues);
                const type = extractSchemaType(obj as Record<string, unknown>);
                if (type) schemaTypes.push(type);
            }
        }

        const pageIssues = allIssues.filter((i) => i.pageKey === pageKey);
        const errorCount = pageIssues.filter((i) => i.severity === 'error').length;
        const warningCount = pageIssues.filter((i) => i.severity === 'warning').length;

        pageMap.set(pageKey, {
            pageKey,
            pageUrl,
            schemaTypes,
            errorCount,
            warningCount,
            valid: errorCount === 0,
        });
    }

    // 2. Scan global organization schema from site_settings
    try {
        const { rows: settingsRows } = await query<{ value: string }>(
            'SELECT value FROM site_settings WHERE key = \'global_seo_defaults\' LIMIT 1'
        );

        if (settingsRows.length > 0) {
            const globalConfig = JSON.parse(settingsRows[0].value);
            const orgSchema = globalConfig?.organizationSchemaJsonLd;

            if (orgSchema && typeof orgSchema === 'string' && orgSchema.trim()) {
                try {
                    const parsed = JSON.parse(orgSchema);
                    const objects = Array.isArray(parsed) ? parsed : [parsed];
                    for (const obj of objects) {
                        if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
                            const issues = validateJsonLd(
                                obj as Record<string, unknown>,
                                'global:organization',
                                '/'
                            );
                            allIssues.push(...issues);
                            const type = extractSchemaType(obj as Record<string, unknown>);
                            if (type) {
                                const existing = pageMap.get('global:organization');
                                const schemaTypes = existing?.schemaTypes ?? [];
                                schemaTypes.push(type);
                                pageMap.set('global:organization', {
                                    pageKey: 'global:organization',
                                    pageUrl: '/',
                                    schemaTypes,
                                    errorCount: issues.filter((i) => i.severity === 'error').length,
                                    warningCount: issues.filter((i) => i.severity === 'warning').length,
                                    valid: issues.filter((i) => i.severity === 'error').length === 0,
                                });
                            }
                        }
                    }
                } catch {
                    allIssues.push({
                        pageKey: 'global:organization',
                        pageUrl: '/',
                        schemaType: 'Organization',
                        field: 'organizationSchemaJsonLd',
                        message: 'Global organization JSON-LD is not valid JSON.',
                        severity: 'error',
                    });
                    pageMap.set('global:organization', {
                        pageKey: 'global:organization',
                        pageUrl: '/',
                        schemaTypes: [],
                        errorCount: 1,
                        warningCount: 0,
                        valid: false,
                    });
                }
            }
        }
    } catch {
        // Ignore if site_settings query fails
    }

    const pages = Array.from(pageMap.values());

    return {
        totalPages: pages.length,
        pagesWithSchema: pages.filter((p) => p.schemaTypes.length > 0).length,
        pagesWithErrors: pages.filter((p) => !p.valid).length,
        issues: allIssues,
        pages,
        auditedAt: now,
    };
}
