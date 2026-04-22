import { query } from '@/db/drizzle';
import { getSiteUrlForLocale } from '@/lib/seoConfig';

export type HreflangAuditSourceType =
    | 'page_seo_overrides'
    | 'price_list_seo_config'
    | 'content_locations'
    | 'patient_content';

export type HreflangAuditIssueCode =
    | 'invalid_payload'
    | 'missing_locale'
    | 'missing_x_default'
    | 'locale_url_mismatch'
    | 'unresolved_target'
    | 'missing_return_link'
    | 'wrong_return_link';

export interface HreflangAuditRecord {
    sourceType: HreflangAuditSourceType;
    sourceKey: string;
    sourceLabel: string;
    canonicalUrl: string | null;
    hreflang: Record<string, string>;
}

export interface HreflangAuditIssue {
    sourceType: HreflangAuditSourceType;
    sourceKey: string;
    sourceLabel: string;
    code: HreflangAuditIssueCode;
    severity: 'warning' | 'error';
    locale: string | null;
    targetLocale: string | null;
    url: string | null;
    message: string;
}

export interface HreflangAuditReport {
    summary: {
        auditedSources: number;
        issueCount: number;
        errorCount: number;
        warningCount: number;
        sourcesWithIssues: number;
    };
    issues: HreflangAuditIssue[];
    sources: HreflangAuditRecord[];
}

interface PageOverrideRow {
    page_key: string;
    canonical_url: string | null;
    hreflang_overrides: unknown;
}

interface ContentLocationRow {
    id: number;
    canonical_url: string | null;
    title_variant: string | null;
    hreflang_overrides: unknown;
}

interface PatientContentRow {
    id: number;
    slug: string;
    title: string;
    canonical_url: string | null;
    hreflang_overrides: unknown;
}

const SUPPORTED_LOCALES = ['pl', 'en', 'de'] as const;
const ABSOLUTE_BASE = getSiteUrlForLocale('pl');

function parseRawHreflang(raw: unknown): Record<string, string> | null {
    if (!raw) return null;

    let parsed: unknown = raw;
    if (typeof raw === 'string') {
        const trimmed = raw.trim();
        if (!trimmed) return null;
        try {
            parsed = JSON.parse(trimmed);
        } catch {
            return null;
        }
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;

    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof value !== 'string') continue;
        const normalizedKey = key.trim();
        const normalizedValue = value.trim();
        if (!normalizedKey || !normalizedValue) continue;
        result[normalizedKey] = normalizedValue;
    }

    return Object.keys(result).length > 0 ? result : null;
}

function normalizeAbsoluteUrl(input: string | null | undefined): string | null {
    const value = String(input ?? '').trim();
    if (!value) return null;
    try {
        const url = new URL(value, ABSOLUTE_BASE);
        url.hash = '';
        if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, '');
        return url.toString();
    } catch {
        return null;
    }
}

function inferLocaleFromUrl(input: string): string | null {
    try {
        const url = new URL(input, ABSOLUTE_BASE);
        const match = url.pathname.match(/^\/(pl|en|de)(\/|$)/i);
        return match ? match[1].toLowerCase() : null;
    } catch {
        return null;
    }
}

async function loadPageOverrideRecords(): Promise<HreflangAuditRecord[]> {
    const { rows } = await query<PageOverrideRow>(
        `SELECT page_key, MAX(canonical_url) AS canonical_url, MAX(hreflang_overrides) AS hreflang_overrides
         FROM page_seo_overrides
         WHERE hreflang_overrides IS NOT NULL
         GROUP BY page_key
         ORDER BY page_key ASC`
    );

    const result: HreflangAuditRecord[] = [];
    for (const row of rows) {
        const hreflang = parseRawHreflang(row.hreflang_overrides);
        if (!hreflang) continue;
        const sourceType = row.page_key === 'cennik' ? 'price_list_seo_config' : 'page_seo_overrides';
        result.push({
            sourceType,
            sourceKey: row.page_key,
            sourceLabel: sourceType === 'price_list_seo_config' ? 'Price List SEO Config' : row.page_key,
            canonicalUrl: row.canonical_url,
            hreflang,
        });
    }
    return result;
}

async function loadContentLocationRecords(): Promise<HreflangAuditRecord[]> {
    const { rows } = await query<ContentLocationRow>(
        `SELECT id, canonical_url, title_variant, hreflang_overrides
         FROM content_locations
         WHERE is_deleted = 0
           AND is_published = 1
           AND hreflang_overrides IS NOT NULL
         ORDER BY id ASC`
    );

    const result: HreflangAuditRecord[] = [];
    for (const row of rows) {
        const hreflang = parseRawHreflang(row.hreflang_overrides);
        if (!hreflang) continue;
        result.push({
            sourceType: 'content_locations',
            sourceKey: String(row.id),
            sourceLabel: row.title_variant?.trim() || `content_location:${row.id}`,
            canonicalUrl: row.canonical_url,
            hreflang,
        });
    }
    return result;
}

async function loadPatientContentRecords(): Promise<HreflangAuditRecord[]> {
    const { rows } = await query<PatientContentRow>(
        `SELECT id,
                slug,
                title,
                COALESCE(seo_metadata->>'canonicalUrl', '') AS canonical_url,
                seo_metadata->'hreflangOverrides' AS hreflang_overrides
         FROM patient_content
         WHERE is_published = 1
           AND seo_metadata IS NOT NULL
           AND seo_metadata->'hreflangOverrides' IS NOT NULL
         ORDER BY id ASC`
    );

    const result: HreflangAuditRecord[] = [];
    for (const row of rows) {
        const hreflang = parseRawHreflang(row.hreflang_overrides);
        if (!hreflang) continue;
        result.push({
            sourceType: 'patient_content',
            sourceKey: String(row.id),
            sourceLabel: row.title?.trim() || row.slug,
            canonicalUrl: row.canonical_url || `/dla-pacjentow/${row.slug}`,
            hreflang,
        });
    }
    return result;
}

function pushIssue(
    issues: HreflangAuditIssue[],
    source: HreflangAuditRecord,
    issue: Omit<HreflangAuditIssue, 'sourceType' | 'sourceKey' | 'sourceLabel'>
) {
    issues.push({
        sourceType: source.sourceType,
        sourceKey: source.sourceKey,
        sourceLabel: source.sourceLabel,
        ...issue,
    });
}

export async function buildHreflangAuditReport(): Promise<HreflangAuditReport> {
    const sources = [
        ...(await loadPageOverrideRecords()),
        ...(await loadContentLocationRecords()),
        ...(await loadPatientContentRecords()),
    ];

    const issues: HreflangAuditIssue[] = [];
    const urlIndex = new Map<string, HreflangAuditRecord>();

    for (const source of sources) {
        for (const href of Object.values(source.hreflang)) {
            const normalized = normalizeAbsoluteUrl(href);
            if (normalized) urlIndex.set(normalized, source);
        }
        const normalizedCanonical = normalizeAbsoluteUrl(source.canonicalUrl);
        if (normalizedCanonical) urlIndex.set(normalizedCanonical, source);
    }

    for (const source of sources) {
        if (!source.hreflang || Object.keys(source.hreflang).length === 0) {
            pushIssue(issues, source, {
                code: 'invalid_payload',
                severity: 'error',
                locale: null,
                targetLocale: null,
                url: null,
                message: 'Hreflang payload is missing or invalid JSON.',
            });
            continue;
        }

        for (const locale of SUPPORTED_LOCALES) {
            if (!source.hreflang[locale]) {
                pushIssue(issues, source, {
                    code: 'missing_locale',
                    severity: 'warning',
                    locale,
                    targetLocale: null,
                    url: null,
                    message: `Missing hreflang entry for locale '${locale}'.`,
                });
            }
        }

        if (!source.hreflang['x-default']) {
            pushIssue(issues, source, {
                code: 'missing_x_default',
                severity: 'warning',
                locale: 'x-default',
                targetLocale: null,
                url: null,
                message: 'Missing x-default hreflang entry.',
            });
        }

        for (const [locale, href] of Object.entries(source.hreflang)) {
            const normalizedHref = normalizeAbsoluteUrl(href);
            if (!normalizedHref) {
                pushIssue(issues, source, {
                    code: 'invalid_payload',
                    severity: 'error',
                    locale,
                    targetLocale: null,
                    url: href,
                    message: `Invalid URL for hreflang '${locale}'.`,
                });
                continue;
            }

            if (locale !== 'x-default') {
                const inferredLocale = inferLocaleFromUrl(normalizedHref);
                if (inferredLocale !== locale) {
                    pushIssue(issues, source, {
                        code: 'locale_url_mismatch',
                        severity: 'error',
                        locale,
                        targetLocale: inferredLocale,
                        url: normalizedHref,
                        message: `Hreflang '${locale}' points to a '${inferredLocale ?? 'unknown'}' locale URL.`,
                    });
                }
            }

            if (locale === 'x-default') continue;

            const targetSource = urlIndex.get(normalizedHref);
            if (!targetSource) {
                pushIssue(issues, source, {
                    code: 'unresolved_target',
                    severity: 'warning',
                    locale,
                    targetLocale: null,
                    url: normalizedHref,
                    message: `Hreflang '${locale}' points to a URL that could not be resolved in tracked SEO sources.`,
                });
                continue;
            }

            const reciprocal = normalizeAbsoluteUrl(targetSource.hreflang[locale]);
            if (!reciprocal) {
                pushIssue(issues, source, {
                    code: 'missing_return_link',
                    severity: 'warning',
                    locale,
                    targetLocale: locale,
                    url: normalizedHref,
                    message: `Target URL is missing a reciprocal '${locale}' hreflang entry.`,
                });
                continue;
            }

            if (reciprocal !== normalizedHref) {
                pushIssue(issues, source, {
                    code: 'wrong_return_link',
                    severity: 'error',
                    locale,
                    targetLocale: locale,
                    url: normalizedHref,
                    message: `Target URL returns a different '${locale}' URL than expected.`,
                });
            }
        }
    }

    const sourcesWithIssues = new Set(issues.map((issue) => `${issue.sourceType}:${issue.sourceKey}`)).size;

    return {
        summary: {
            auditedSources: sources.length,
            issueCount: issues.length,
            errorCount: issues.filter((issue) => issue.severity === 'error').length,
            warningCount: issues.filter((issue) => issue.severity === 'warning').length,
            sourcesWithIssues,
        },
        issues,
        sources,
    };
}
