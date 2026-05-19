import { unstable_cache } from 'next/cache';
import { query } from '@/db/drizzle';
import { normalizeInternalCanonicalPath } from '@/lib/localePublicPaths';

export type LocalSeoLocale = 'pl' | 'en' | 'de';
export type LocalSeoIndexability = 'index' | 'noindex' | 'not_found';

export interface VirtualLocalSeoProcedureRow {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    detailed_description: string | null;
    category: string | null;
    preparations: string | null;
    recovery_time: string | null;
    contraindications: string | null;
    image_url: string | null;
    seo_title: string | null;
    seo_description: string | null;
    seo_keywords: string | null;
    created_at: string | Date;
    updated_at: string | Date;
}

export interface VirtualLocalSeoLocationRow {
    id: number;
    name: string;
    slug: string;
    country: string;
    country_code: string | null;
    region: string | null;
    distance_from_clinic_km: number | null;
    parking_info: string | null;
    public_transport_info: string | null;
    accommodation_info: string | null;
    nearby_landmarks: string[] | null;
    meta_title: string | null;
    meta_description: string | null;
    seo_keywords: string | null;
    population: number | null;
    is_primary: number;
    order_index: number;
    updated_at: string | Date;
}

export interface VirtualLocalSeoContentOverrideRow {
    id: number;
    title_variant: string | null;
    description_variant: string | null;
    content_variant: string | null;
    schema_markup: unknown;
    ai_generated_content: string | null;
    ai_content_status: string | null;
    canonical_url: string | null;
    is_canonical: number;
    robots_directives: string | null;
    og_title: string | null;
    og_description: string | null;
    og_image_url: string | null;
    og_image_alt: string | null;
    h1_override: string | null;
    image_alt: string | null;
    created_at: string | Date;
    updated_at: string | Date;
}

export interface VirtualLocalSeoFaqRow {
    question: string;
    answer: string;
    speakable_question: string | null;
    speakable_answer: string | null;
    category: string | null;
}

export interface VirtualLocalSeoPhysicianRow {
    id: number;
    name: string;
    title: string;
    slug: string;
    specialization: string | null;
    specialties: string | null;
    top_skills: string | null;
    achievements: string | null;
    groups_clubs: string | null;
    best_procedures: string | null;
    bio: string | null;
    image_url: string | null;
    image_alt: string | null;
    email: string | null;
    phone: string | null;
    seo_description: string | null;
    seo_keywords: string | null;
    total_surgeries: number | null;
    happy_patients_percent: number | null;
    seo_data: unknown;
}

export interface VirtualLocalSeoPage {
    indexability: LocalSeoIndexability;
    procedure: VirtualLocalSeoProcedureRow | null;
    location: VirtualLocalSeoLocationRow | null;
    contentLocation: VirtualLocalSeoContentOverrideRow | null;
    faqs: VirtualLocalSeoFaqRow[];
    physicians: VirtualLocalSeoPhysicianRow[];
    canonicalPath: string;
    noindexReasons: string[];
    title: string;
    description: string;
    keywords: string[];
    lastModified: string;
}

export interface VirtualLocalSeoSitemapItem {
    procedure_slug: string;
    location_slug: string;
    updated_at: string;
}

export interface VirtualLocalSeoShardInfo {
    totalUrls: number;
    shardSize: number;
    shardCount: number;
}

const MIN_PROCEDURE_WORDS = 80;
const MIN_VIRTUAL_PAGE_WORDS = 80;
export const LOCAL_SEO_SITEMAP_SHARD_SIZE = 45000;

function normalizeLocale(locale: string): LocalSeoLocale {
    return locale === 'en' || locale === 'de' ? locale : 'pl';
}

function countWords(value: string | null | undefined): number {
    const text = String(value || '').trim();
    return text ? text.split(/\s+/).filter(Boolean).length : 0;
}

function hasNoindexDirective(value: string | null | undefined): boolean {
    return String(value || '').toLowerCase().includes('noindex');
}

function parseStringArray(input: unknown): string[] | null {
    if (!input) return null;
    if (Array.isArray(input)) {
        const values = input.filter((item): item is string => typeof item === 'string');
        return values.length > 0 ? values : null;
    }
    if (typeof input === 'string') {
        try {
            const parsed = JSON.parse(input) as unknown;
            if (Array.isArray(parsed)) {
                const values = parsed.filter((item): item is string => typeof item === 'string');
                return values.length > 0 ? values : null;
            }
        } catch {
            return null;
        }
    }
    return null;
}

function isCanonicalForPath(canonicalUrl: string | null | undefined, internalPath: string): boolean {
    const normalized = normalizeInternalCanonicalPath(canonicalUrl || undefined);
    return normalized === '/' || normalized === internalPath;
}

function isoDate(value: string | Date | null | undefined): string {
    if (!value) return new Date().toISOString();
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

async function loadProcedure(slug: string): Promise<VirtualLocalSeoProcedureRow | null> {
    const { rows } = await query<VirtualLocalSeoProcedureRow>(
        `SELECT id, name, slug, description, detailed_description, category,
                preparations, recovery_time, contraindications, image_url,
                seo_title, seo_description, seo_keywords, created_at, updated_at
         FROM procedures
         WHERE slug = $1
           AND is_active = 1
           AND COALESCE(is_archived, 0) = 0
         LIMIT 1`,
        [slug]
    );
    return rows[0] ?? null;
}

async function loadLocation(slug: string): Promise<VirtualLocalSeoLocationRow | null> {
    const { rows } = await query<VirtualLocalSeoLocationRow & { nearby_landmarks_raw: unknown }>(
        `SELECT id, name, slug, country, country_code, region, distance_from_clinic_km,
                parking_info, public_transport_info, accommodation_info,
                nearby_landmarks AS nearby_landmarks_raw, meta_title, meta_description,
                seo_keywords, population, is_primary, order_index, updated_at
         FROM locations
         WHERE slug = $1
           AND is_active = 1
         LIMIT 1`,
        [slug]
    );
    const row = rows[0];
    return row ? { ...row, nearby_landmarks: parseStringArray(row.nearby_landmarks_raw) } : null;
}

async function loadOverride(
    entityId: number,
    locationId: number,
    locale: LocalSeoLocale
): Promise<VirtualLocalSeoContentOverrideRow | null> {
    const { rows } = await query<VirtualLocalSeoContentOverrideRow>(
        `SELECT cl.id,
                COALESCE(tt.value, cl.title_variant) AS title_variant,
                COALESCE(td.value, cl.description_variant) AS description_variant,
                COALESCE(tc.value, cl.content_variant) AS content_variant,
                cl.schema_markup,
                cl.ai_generated_content,
                cl.ai_content_status,
                cl.canonical_url,
                cl.is_canonical,
                cl.robots_directives,
                cl.og_title,
                cl.og_description,
                cl.og_image_url,
                cl.og_image_alt,
                cl.h1_override,
                cl.image_alt,
                cl.created_at,
                cl.updated_at
         FROM content_locations cl
         LEFT JOIN content_translations tt
           ON tt.entity_type = 'content_locations'
          AND tt.entity_id = cl.id
          AND tt.field_name = 'title_variant'
          AND tt.lang = $3
         LEFT JOIN content_translations td
           ON td.entity_type = 'content_locations'
          AND td.entity_id = cl.id
          AND td.field_name = 'description_variant'
          AND td.lang = $3
         LEFT JOIN content_translations tc
           ON tc.entity_type = 'content_locations'
          AND tc.entity_id = cl.id
          AND tc.field_name = 'content_variant'
          AND tc.lang = $3
         WHERE cl.entity_type = 'procedure'
           AND cl.entity_id = $1
           AND cl.location_id = $2
           AND COALESCE(cl.is_deleted, 0) = 0
           AND COALESCE(cl.is_published, 1) = 1
         LIMIT 1`,
        [entityId, locationId, locale]
    );
    return rows[0] ?? null;
}

async function loadFaqs(
    entityId: number,
    locationId: number,
    locale: LocalSeoLocale
): Promise<VirtualLocalSeoFaqRow[]> {
    const { rows } = await query<VirtualLocalSeoFaqRow>(
        `SELECT COALESCE(CASE WHEN $3 = 'en' THEN question_en WHEN $3 = 'de' THEN question_de END, question) AS question,
                COALESCE(CASE WHEN $3 = 'en' THEN answer_en WHEN $3 = 'de' THEN answer_de END, answer) AS answer,
                speakable_question,
                speakable_answer,
                category
         FROM location_faqs
         WHERE entity_type = 'procedure'
           AND entity_id = $1
           AND location_id = $2
           AND is_published = 1
         ORDER BY order_index ASC, created_at ASC`,
        [entityId, locationId, locale]
    );
    return rows;
}

async function loadPhysicians(procedureId: number): Promise<VirtualLocalSeoPhysicianRow[]> {
    const { rows } = await query<VirtualLocalSeoPhysicianRow>(
        `SELECT s.id, s.name, s.title, s.slug, s.specialization, s.specialties,
                s.top_skills, s.achievements, s.groups_clubs, s.best_procedures,
                s.bio, s.image_url, s.image_alt, s.email, s.phone,
                s.seo_description, s.seo_keywords, s.total_surgeries,
                s.happy_patients_percent, s.seo_data
         FROM staff s
         INNER JOIN staff_procedures sp ON sp.staff_id = s.id
         WHERE sp.procedure_id = $1
           AND s.is_active = 1
         ORDER BY s.order_index ASC, s.id ASC
         LIMIT 5`,
        [procedureId]
    );
    return rows;
}

export function evaluateVirtualLocalSeoIndexability(input: {
    procedure: Pick<VirtualLocalSeoProcedureRow, 'description' | 'detailed_description' | 'seo_title' | 'seo_description'>;
    location: Pick<VirtualLocalSeoLocationRow, 'name' | 'country'>;
    contentLocation: Pick<VirtualLocalSeoContentOverrideRow, 'content_variant' | 'ai_generated_content' | 'robots_directives' | 'canonical_url'> | null;
    canonicalPath: string;
}): { indexability: Exclude<LocalSeoIndexability, 'not_found'>; reasons: string[] } {
    const reasons: string[] = [];
    const procedureWords = countWords(`${input.procedure.description || ''} ${input.procedure.detailed_description || ''}`);
    const localWords = countWords(`${input.contentLocation?.content_variant || ''} ${input.contentLocation?.ai_generated_content || ''}`);

    if (procedureWords < MIN_PROCEDURE_WORDS) reasons.push('procedure_content_below_threshold');
    if (localWords > 0 && localWords < MIN_VIRTUAL_PAGE_WORDS) reasons.push('local_override_below_threshold');
    if (hasNoindexDirective(input.contentLocation?.robots_directives)) reasons.push('robots_noindex');
    if (!isCanonicalForPath(input.contentLocation?.canonical_url, input.canonicalPath)) reasons.push('canonical_points_elsewhere');

    return { indexability: reasons.length === 0 ? 'index' : 'noindex', reasons };
}

export async function getVirtualLocalSeoProcedurePage(
    slug: string,
    locationSlug: string,
    localeInput: string
): Promise<VirtualLocalSeoPage> {
    const locale = normalizeLocale(localeInput);
    const canonicalPath = `/zabiegi/${slug}/${locationSlug}`;
    const [procedure, location] = await Promise.all([loadProcedure(slug), loadLocation(locationSlug)]);

    if (!procedure || !location) {
        return {
            indexability: 'not_found',
            procedure,
            location,
            contentLocation: null,
            faqs: [],
            physicians: [],
            canonicalPath,
            noindexReasons: ['missing_procedure_or_location'],
            title: 'Not Found',
            description: 'Page not found',
            keywords: [],
            lastModified: new Date().toISOString(),
        };
    }

    const [contentLocation, faqs, physicians] = await Promise.all([
        loadOverride(procedure.id, location.id, locale),
        loadFaqs(procedure.id, location.id, locale),
        loadPhysicians(procedure.id),
    ]);
    const evaluation = evaluateVirtualLocalSeoIndexability({ procedure, location, contentLocation, canonicalPath });
    const title = contentLocation?.title_variant ?? `${procedure.name} ${location.name}`;
    const description =
        contentLocation?.description_variant ??
        `${procedure.name} dla pacjentów z ${location.name}. Konsultacja w Art Medical Center Szczecin pozwala indywidualnie omówić wskazania, przygotowanie i możliwy plan leczenia.`;
    const keywordSource = procedure.seo_keywords
        ? procedure.seo_keywords.split(',').map((item) => item.trim()).filter(Boolean)
        : [procedure.name.toLowerCase(), location.name.toLowerCase(), 'konsultacja medyczna', 'szczecin'];

    return {
        indexability: evaluation.indexability,
        procedure,
        location,
        contentLocation,
        faqs,
        physicians,
        canonicalPath,
        noindexReasons: evaluation.reasons,
        title,
        description,
        keywords: [...keywordSource, location.country].filter(Boolean),
        lastModified: isoDate(contentLocation?.updated_at ?? procedure.updated_at ?? location.updated_at),
    };
}

// AMC 21-System: Performance (System 10) + SEO Intelligence (System 9)
// Cache key includes procedure and location slugs for targeted revalidation
export function getCachedVirtualLocalSeoProcedurePage(
    slug: string,
    locationSlug: string,
    locale: LocalSeoLocale
) {
    return unstable_cache(
        () => getVirtualLocalSeoProcedurePage(slug, locationSlug, locale),
        [`virtual-local-seo-${slug}-${locationSlug}-${locale}`],
        {
            revalidate: 300,
            tags: [
                'local-seo',
                'procedures',
                'locations',
                `procedure-location-${slug}-${locationSlug}`,
                `procedure-${slug}`,
                `location-${locationSlug}`,
            ],
        }
    )();
}

export async function getVirtualLocalSeoShardInfo(): Promise<VirtualLocalSeoShardInfo> {
    // AMC 21-System: SEO Intelligence (System 9) + Performance (System 10)
    // Align shard count calculation with the filtered sitemap query
    const { rows } = await query<{ total_urls: string }>(
        `SELECT COUNT(*)::text AS total_urls
         FROM procedures p
         CROSS JOIN locations l
         LEFT JOIN content_locations cl
           ON cl.entity_type = 'procedure'
           AND cl.entity_id = p.id
           AND cl.location_id = l.id
           AND COALESCE(cl.is_deleted, 0) = 0
           AND COALESCE(cl.is_published, 1) = 1
         WHERE p.is_active = 1
           AND COALESCE(p.is_archived, 0) = 0
           AND p.slug IS NOT NULL
           AND TRIM(p.slug) <> ''
           AND l.is_active = 1
           AND l.slug IS NOT NULL
           AND TRIM(l.slug) <> ''
           AND COALESCE(LENGTH(TRIM(CONCAT_WS(' ', p.description, p.detailed_description))) - LENGTH(REPLACE(TRIM(CONCAT_WS(' ', p.description, p.detailed_description)), ' ', '')) + 1, 0) >= $1
           AND (cl.robots_directives IS NULL OR LOWER(cl.robots_directives) NOT LIKE '%noindex%')
           AND (
             cl.canonical_url IS NULL
             OR TRIM(cl.canonical_url) = ''
             OR TRIM(cl.canonical_url) = '/zabiegi/' || p.slug || '/' || l.slug
           )
           AND (
             cl.content_variant IS NULL
             OR COALESCE(LENGTH(TRIM(CONCAT_WS(' ', cl.content_variant, cl.ai_generated_content))) - LENGTH(REPLACE(TRIM(CONCAT_WS(' ', cl.content_variant, cl.ai_generated_content)), ' ', '')) + 1, 0) >= $2
           )`,
        [MIN_PROCEDURE_WORDS, MIN_VIRTUAL_PAGE_WORDS]
    );
    const totalUrls = Number(rows[0]?.total_urls ?? 0);
    return {
        totalUrls,
        shardSize: LOCAL_SEO_SITEMAP_SHARD_SIZE,
        shardCount: Math.ceil(totalUrls / LOCAL_SEO_SITEMAP_SHARD_SIZE),
    };
}

export async function listVirtualLocalSeoSitemapItems(shard: number): Promise<VirtualLocalSeoSitemapItem[]> {
    const safeShard = Number.isFinite(shard) && shard > 0 ? Math.floor(shard) : 1;
    const offset = (safeShard - 1) * LOCAL_SEO_SITEMAP_SHARD_SIZE;

    // AMC 21-System: SEO Intelligence (System 9) + Structured Data (System 14)
    // CRITICAL FIX: Sitemap must only include URLs that the page will actually index.
    // Aligns sitemap generation with evaluateVirtualLocalSeoIndexability() logic.
    const { rows } = await query<VirtualLocalSeoSitemapItem>(
        `SELECT p.slug AS procedure_slug,
                l.slug AS location_slug,
                GREATEST(p.updated_at, COALESCE(cl.updated_at, l.updated_at))::text AS updated_at
         FROM procedures p
         CROSS JOIN locations l
         LEFT JOIN content_locations cl
           ON cl.entity_type = 'procedure'
           AND cl.entity_id = p.id
           AND cl.location_id = l.id
           AND COALESCE(cl.is_deleted, 0) = 0
           AND COALESCE(cl.is_published, 1) = 1
         WHERE p.is_active = 1
           AND COALESCE(p.is_archived, 0) = 0
           AND p.slug IS NOT NULL
           AND TRIM(p.slug) <> ''
           AND l.is_active = 1
           AND l.slug IS NOT NULL
           AND TRIM(l.slug) <> ''
           -- Procedure must have sufficient content (matches page logic)
           AND COALESCE(LENGTH(TRIM(CONCAT_WS(' ', p.description, p.detailed_description))) - LENGTH(REPLACE(TRIM(CONCAT_WS(' ', p.description, p.detailed_description)), ' ', '')) + 1, 0) >= $1
           -- Exclude if content_location has noindex directive
           AND (cl.robots_directives IS NULL OR LOWER(cl.robots_directives) NOT LIKE '%noindex%')
           -- Exclude if canonical points elsewhere (not self-canonical)
           AND (
             cl.canonical_url IS NULL
             OR TRIM(cl.canonical_url) = ''
             OR TRIM(cl.canonical_url) = '/zabiegi/' || p.slug || '/' || l.slug
             OR TRIM(cl.canonical_url) = 'https://' || (SELECT value FROM site_settings WHERE key = 'site_url' LIMIT 1) || '/zabiegi/' || p.slug || '/' || l.slug
           )
           -- If content_location exists with content, it must meet minimum threshold
           AND (
             cl.content_variant IS NULL
             OR COALESCE(LENGTH(TRIM(CONCAT_WS(' ', cl.content_variant, cl.ai_generated_content))) - LENGTH(REPLACE(TRIM(CONCAT_WS(' ', cl.content_variant, cl.ai_generated_content)), ' ', '')) + 1, 0) >= $2
           )
         ORDER BY p.order_index ASC, p.slug ASC, l.is_primary DESC, l.distance_from_clinic_km ASC NULLS LAST, l.order_index ASC, l.slug ASC
         LIMIT $3 OFFSET $4`,
        [MIN_PROCEDURE_WORDS, MIN_VIRTUAL_PAGE_WORDS, LOCAL_SEO_SITEMAP_SHARD_SIZE, offset]
    );
    return rows;
}
