export type SeoSentinelLevel = 'red' | 'yellow' | 'green';
export type SeoSentinelProfile =
    | 'default'
    | 'procedures'
    | 'staff'
    | 'news'
    | 'local-seo'
    | 'patient-content';

export interface SeoSentinelInput {
    metaTitle?: string;
    metaDescription?: string;
    h1?: string;
    slug?: string;
    canonicalUrl?: string;
    schemaMarkup?: unknown;
    schemaExpectedTypes?: string[];
    requireSchema?: boolean;
    hreflangOverrides?: unknown;
    requireHreflang?: boolean;
    locales?: string[];
    profile?: SeoSentinelProfile;
    isDraft?: boolean;
}

type CheckStatus = 'pass' | 'warning' | 'error';

export interface SeoSentinelCheck {
    id: string;
    label: string;
    weight: number;
    status: CheckStatus;
    score: number;
    message: string;
}

export interface SeoSentinelReport {
    score: number;
    level: SeoSentinelLevel;
    checks: SeoSentinelCheck[];
    errors: string[];
    warnings: string[];
    canPublish: boolean;
    schemaSnippet: string;
    hreflangSnippet: string;
}

interface SeoSentinelProfileConfig {
    weights: {
        metaTitle: number;
        metaDescription: number;
        h1: number;
        slug: number;
        schema: number;
        hreflang: number;
    };
    thresholds: {
        green: number;
        yellow: number;
        publish: number;
        publishDraft: number;
    };
}

const PROFILE_CONFIGS: Record<SeoSentinelProfile, SeoSentinelProfileConfig> = {
    default: {
        weights: {
            metaTitle: 15,
            metaDescription: 15,
            h1: 10,
            slug: 10,
            schema: 20,
            hreflang: 20,
        },
        thresholds: {
            green: 80,
            yellow: 50,
            publish: 70,
            publishDraft: 60,
        },
    },
    procedures: {
        weights: {
            metaTitle: 20,
            metaDescription: 20,
            h1: 15,
            slug: 15,
            schema: 30,
            hreflang: 0,
        },
        thresholds: {
            green: 82,
            yellow: 55,
            publish: 74,
            publishDraft: 64,
        },
    },
    staff: {
        weights: {
            metaTitle: 18,
            metaDescription: 18,
            h1: 14,
            slug: 12,
            schema: 38,
            hreflang: 0,
        },
        thresholds: {
            green: 82,
            yellow: 55,
            publish: 74,
            publishDraft: 64,
        },
    },
    news: {
        weights: {
            metaTitle: 18,
            metaDescription: 18,
            h1: 12,
            slug: 14,
            schema: 24,
            hreflang: 14,
        },
        thresholds: {
            green: 80,
            yellow: 52,
            publish: 75,
            publishDraft: 62,
        },
    },
    'local-seo': {
        weights: {
            metaTitle: 14,
            metaDescription: 14,
            h1: 10,
            slug: 10,
            schema: 26,
            hreflang: 26,
        },
        thresholds: {
            green: 82,
            yellow: 55,
            publish: 80,
            publishDraft: 65,
        },
    },
    'patient-content': {
        weights: {
            metaTitle: 20,
            metaDescription: 20,
            h1: 15,
            slug: 15,
            schema: 15,
            hreflang: 15,
        },
        thresholds: {
            green: 78,
            yellow: 50,
            publish: 68,
            publishDraft: 58,
        },
    },
};

function getProfileConfig(profile?: SeoSentinelProfile): SeoSentinelProfileConfig {
    if (!profile) return PROFILE_CONFIGS.default;
    return PROFILE_CONFIGS[profile] ?? PROFILE_CONFIGS.default;
}

const REQUIRED_FIELDS_BY_TYPE: Record<string, string[]> = {
    MedicalBusiness: ['@context', '@type', 'name', 'url', 'address', 'telephone', 'priceRange'],
    MedicalClinic: ['@context', '@type', 'name', 'url', 'address', 'telephone', 'priceRange'],
    MedicalProcedure: ['@context', '@type', 'name', 'description', 'procedureType', 'url'],
    NewsArticle: ['@context', '@type', 'headline', 'description', 'datePublished'],
    Article: ['@context', '@type', 'headline', 'description'],
    Person: ['@context', '@type', 'name', 'url'],
    WebPage: ['@context', '@type', 'name', 'url'],
};

const ISO_LANG_CODE_REGEX = /^[a-z]{2}(?:-[A-Z]{2})?$/;

function toRecord(value: unknown): Record<string, unknown> | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return null;
    }
    return value as Record<string, unknown>;
}

function parseJsonMaybe(value: unknown): { parsed: unknown | null; error: string | null } {
    if (value == null) return { parsed: null, error: null };
    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!trimmed) return { parsed: null, error: null };
        try {
            return { parsed: JSON.parse(trimmed), error: null };
        } catch {
            return { parsed: null, error: 'Invalid JSON syntax' };
        }
    }
    return { parsed: value, error: null };
}

function normalizeScore(score: number): number {
    return Math.max(0, Math.min(100, Math.round(score)));
}

function slugIsOptimized(slug: string): boolean {
    if (!slug) return false;
    if (slug.length < 3 || slug.length > 80) return false;
    return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

function extractSchemaTypes(schema: unknown): string[] {
    const root = toRecord(schema);
    if (!root) return [];

    const bucket = new Set<string>();
    const pushType = (candidate: unknown) => {
        if (typeof candidate === 'string' && candidate.trim()) {
            bucket.add(candidate.trim());
        }
        if (Array.isArray(candidate)) {
            candidate.forEach((entry) => {
                if (typeof entry === 'string' && entry.trim()) {
                    bucket.add(entry.trim());
                }
            });
        }
    };

    pushType(root['@type']);

    const graph = root['@graph'];
    if (Array.isArray(graph)) {
        for (const node of graph) {
            const record = toRecord(node);
            if (record) {
                pushType(record['@type']);
            }
        }
    }

    return Array.from(bucket);
}

function hasField(schema: Record<string, unknown>, field: string): boolean {
    if (field === '@context' || field === '@type') {
        const value = schema[field];
        return value !== undefined && value !== null && String(value).trim().length > 0;
    }
    const value = schema[field];
    if (typeof value === 'string') return value.trim().length > 0;
    return value !== undefined && value !== null;
}

function buildGeneratedSchemaSnippet(input: SeoSentinelInput): string {
    const expectedType = input.schemaExpectedTypes?.[0] || 'WebPage';
    const title = input.h1?.trim() || input.metaTitle?.trim() || 'Untitled Page';
    const description = input.metaDescription?.trim() || 'Add a concise page description.';
    const canonical = input.canonicalUrl?.trim() || 'https://artmedicalcenter.com/path';

    const base: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': expectedType,
        name: title,
        description,
        url: canonical,
    };

    if (expectedType === 'MedicalBusiness' || expectedType === 'MedicalClinic') {
        base.telephone = '+48-000-000-000';
        base.priceRange = '$$$';
        base.address = {
            '@type': 'PostalAddress',
            streetAddress: 'Street name 1',
            addressLocality: 'Warszawa',
            postalCode: '00-000',
            addressCountry: 'PL',
        };
    }

    if (expectedType === 'MedicalProcedure') {
        base.procedureType = 'AestheticProcedure';
    }

    if (expectedType === 'NewsArticle' || expectedType === 'Article') {
        base.headline = title;
        base.datePublished = new Date().toISOString();
    }

    return JSON.stringify(base, null, 2);
}

function buildGeneratedHreflangSnippet(input: SeoSentinelInput): string {
    const locales = input.locales?.length ? input.locales : ['pl', 'en', 'de'];
    const canonical = input.canonicalUrl?.trim() || 'https://artmedicalcenter.com/pl/path';
    const domain = canonical.replace(/\/(pl|en|de)(\/|$).*/, '');
    const path = canonical.replace(/^https?:\/\/[^/]+/, '').replace(/^\/(pl|en|de)/, '') || '/path';

    const result: Record<string, string> = {};
    for (const locale of locales) {
        result[locale] = `${domain}/${locale}${path.startsWith('/') ? '' : '/'}${path}`;
    }
    result['x-default'] = result.pl || canonical;
    return JSON.stringify(result, null, 2);
}

function validateSchema(input: SeoSentinelInput, weight: number): SeoSentinelCheck {
    const parsed = parseJsonMaybe(input.schemaMarkup);
    const required = input.requireSchema === true;

    if (!parsed.parsed) {
        if (required) {
            return {
                id: 'schema',
                label: 'Schema Markup',
                weight,
                status: 'error',
                score: 0,
                message: parsed.error || 'Schema markup is required',
            };
        }
        return {
            id: 'schema',
            label: 'Schema Markup',
            weight,
            status: 'warning',
            score: 0,
            message: 'Schema missing (optional in this editor)',
        };
    }

    if (parsed.error) {
        return {
            id: 'schema',
            label: 'Schema Markup',
            weight,
            status: 'error',
            score: 0,
            message: `Schema JSON invalid: ${parsed.error}`,
        };
    }

    const schemaObject = toRecord(parsed.parsed);
    if (!schemaObject) {
        return {
            id: 'schema',
            label: 'Schema Markup',
            weight,
            status: 'error',
            score: 0,
            message: 'Schema root must be a JSON object',
        };
    }

    const schemaTypes = extractSchemaTypes(parsed.parsed);
    const expectedTypes = input.schemaExpectedTypes?.length
        ? input.schemaExpectedTypes
        : schemaTypes.length
          ? schemaTypes
          : ['WebPage'];

    const primaryType =
        expectedTypes.find((candidate) => schemaTypes.includes(candidate)) || expectedTypes[0];
    const requiredFields = REQUIRED_FIELDS_BY_TYPE[primaryType] || REQUIRED_FIELDS_BY_TYPE.WebPage;
    const missingFields = requiredFields.filter((field) => !hasField(schemaObject, field));

    if (missingFields.length > 0) {
        return {
            id: 'schema',
            label: 'Schema Markup',
            weight,
            status: 'error',
            score: 0.2,
            message: `Missing required field: ${missingFields.join(', ')} in ${primaryType}`,
        };
    }

    return {
        id: 'schema',
        label: 'Schema Markup',
        weight,
        status: 'pass',
        score: 1,
        message: `Valid JSON-LD for ${primaryType}`,
    };
}

function normalizeHreflangEntries(raw: unknown): Record<string, string> {
    const objectInput = toRecord(raw);
    if (objectInput) {
        const mapped: Record<string, string> = {};
        for (const [key, value] of Object.entries(objectInput)) {
            if (typeof value === 'string') mapped[key] = value;
        }
        return mapped;
    }

    if (Array.isArray(raw)) {
        const mapped: Record<string, string> = {};
        for (const item of raw) {
            const record = toRecord(item);
            if (!record) continue;
            const lang = record.lang;
            const href = record.href;
            if (typeof lang === 'string' && typeof href === 'string') {
                mapped[lang] = href;
            }
        }
        return mapped;
    }

    return {};
}

function validateHreflang(input: SeoSentinelInput, weight: number): SeoSentinelCheck {
    const parsed = parseJsonMaybe(input.hreflangOverrides);
    const required = input.requireHreflang === true;
    const locales = input.locales?.length ? input.locales : ['pl', 'en', 'de'];

    if (!parsed.parsed) {
        if (required) {
            return {
                id: 'hreflang',
                label: 'Hreflang Overrides',
                weight,
                status: 'error',
                score: 0,
                message: parsed.error || 'Hreflang overrides are required',
            };
        }

        return {
            id: 'hreflang',
            label: 'Hreflang Overrides',
            weight,
            status: 'warning',
            score: 0,
            message: 'Hreflang overrides not provided',
        };
    }

    if (parsed.error) {
        return {
            id: 'hreflang',
            label: 'Hreflang Overrides',
            weight,
            status: 'error',
            score: 0,
            message: `Hreflang JSON invalid: ${parsed.error}`,
        };
    }

    const entries = normalizeHreflangEntries(parsed.parsed);
    const keys = Object.keys(entries);
    if (keys.length === 0) {
        return {
            id: 'hreflang',
            label: 'Hreflang Overrides',
            weight,
            status: 'error',
            score: 0,
            message: 'Hreflang must be an object like {"en":"/en/..."}',
        };
    }

    const invalidCodes = keys.filter(
        (key) => key !== 'x-default' && !ISO_LANG_CODE_REGEX.test(key)
    );
    if (invalidCodes.length > 0) {
        return {
            id: 'hreflang',
            label: 'Hreflang Overrides',
            weight,
            status: 'error',
            score: 0,
            message: `Invalid ISO language code(s): ${invalidCodes.join(', ')}`,
        };
    }

    const missingReciprocalLocales = locales.filter((locale) => !keys.includes(locale));
    if (missingReciprocalLocales.length > 0) {
        return {
            id: 'hreflang',
            label: 'Hreflang Overrides',
            weight,
            status: 'warning',
            score: 0.4,
            message: `Missing bidirectional locale variant(s): ${missingReciprocalLocales.join(', ')}`,
        };
    }

    return {
        id: 'hreflang',
        label: 'Hreflang Overrides',
        weight,
        status: 'pass',
        score: 1,
        message: 'Valid ISO codes with bidirectional locale coverage',
    };
}

export function buildSeoSentinelReport(input: SeoSentinelInput): SeoSentinelReport {
    const config = getProfileConfig(input.profile);
    const title = (input.metaTitle || '').trim();
    const description = (input.metaDescription || '').trim();
    const h1 = (input.h1 || '').trim();
    const slug = (input.slug || '').trim();

    const checks: SeoSentinelCheck[] = [
        {
            id: 'meta-title',
            label: 'Meta Title',
            weight: config.weights.metaTitle,
            status: title.length >= 30 && title.length <= 60 ? 'pass' : title ? 'warning' : 'error',
            score: title.length >= 30 && title.length <= 60 ? 1 : title ? 0.5 : 0,
            message:
                title.length === 0
                    ? 'Meta title is required'
                    : title.length > 60
                      ? `Meta title too long (${title.length}/60)`
                      : title.length < 30
                        ? `Meta title too short (${title.length}/30)`
                        : 'Meta title length is optimal',
        },
        {
            id: 'meta-description',
            label: 'Meta Description',
            weight: config.weights.metaDescription,
            status:
                description.length >= 80 && description.length <= 160
                    ? 'pass'
                    : description
                      ? 'warning'
                      : 'error',
            score:
                description.length >= 80 && description.length <= 160 ? 1 : description ? 0.5 : 0,
            message:
                description.length === 0
                    ? 'Meta description is required'
                    : description.length > 160
                      ? `Meta description too long (${description.length}/160)`
                      : description.length < 80
                        ? `Meta description too short (${description.length}/80)`
                        : 'Meta description length is optimal',
        },
        {
            id: 'h1',
            label: 'H1 Check',
            weight: config.weights.h1,
            status: h1.length > 0 ? 'pass' : 'error',
            score: h1.length > 0 ? 1 : 0,
            message: h1.length > 0 ? 'H1 present' : 'Missing H1 heading',
        },
        {
            id: 'slug',
            label: 'URL Slug',
            weight: config.weights.slug,
            status: slugIsOptimized(slug) ? 'pass' : slug ? 'warning' : 'error',
            score: slugIsOptimized(slug) ? 1 : slug ? 0.4 : 0,
            message:
                slug.length === 0
                    ? 'URL slug is required'
                    : slugIsOptimized(slug)
                      ? 'Slug optimized for SEO'
                      : 'Slug should be lowercase, hyphenated, 3-80 chars',
        },
    ];

    const hasSchemaDimension =
        input.requireSchema || Boolean(parseJsonMaybe(input.schemaMarkup).parsed);
    const hasHreflangDimension =
        input.requireHreflang || Boolean(parseJsonMaybe(input.hreflangOverrides).parsed);

    if (hasSchemaDimension && config.weights.schema > 0) {
        checks.push(validateSchema(input, config.weights.schema));
    }

    if (hasHreflangDimension && config.weights.hreflang > 0) {
        checks.push(validateHreflang(input, config.weights.hreflang));
    }

    const totalWeight = checks.reduce((sum, check) => sum + check.weight, 0);
    const weighted = checks.reduce((sum, check) => sum + check.score * check.weight, 0);
    const score = normalizeScore(totalWeight > 0 ? (weighted / totalWeight) * 100 : 0);
    const errors = checks.filter((check) => check.status === 'error').map((check) => check.message);
    const warnings = checks
        .filter((check) => check.status === 'warning')
        .map((check) => check.message);

    const level: SeoSentinelLevel =
        score >= config.thresholds.green
            ? 'green'
            : score >= config.thresholds.yellow
              ? 'yellow'
              : 'red';
    const publishThreshold = input.isDraft
        ? config.thresholds.publishDraft
        : config.thresholds.publish;
    const canPublish = score >= publishThreshold && errors.length === 0;

    return {
        score,
        level,
        checks,
        errors,
        warnings,
        canPublish,
        schemaSnippet: buildGeneratedSchemaSnippet(input),
        hreflangSnippet: buildGeneratedHreflangSnippet(input),
    };
}
