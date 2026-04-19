import { query } from '@/db/drizzle';
import {
    buildSitemapHreflangXml,
    normalizeInternalCanonicalPath,
    toLocalePrefixedPath,
} from '@/lib/localePublicPaths';
import { getSiteUrlForLocale } from '@/lib/seoConfig';

export const SITE_URL = getSiteUrlForLocale('pl');

type Locale = 'en' | 'pl' | 'de';

interface BaseItemRow {
    id: number;
    slug: string;
    updated_at: string;
}

interface ProcedureItemRow extends BaseItemRow {
    canonical_url: string | null;
    description: string | null;
    detailed_description: string | null;
}

interface NewsItemRow extends BaseItemRow {
    excerpt: string | null;
    content: string | null;
}

interface PatientItemRow extends BaseItemRow {
    summary: string | null;
    content: string | null;
}

interface StaffItemRow extends BaseItemRow {
    canonical_url: string | null;
    bio: string | null;
}

interface TranslationRow {
    entity_id: number;
    value: string;
}

const MIN_PROCEDURE_WORDS = 80;
const MIN_NEWS_WORDS = 120;
const MIN_PATIENT_WORDS = 80;
const MIN_STAFF_WORDS = 35;

function countWords(raw: string | null | undefined): number {
    const normalized = String(raw || '').trim();
    if (!normalized) {
        return 0;
    }
    return normalized.split(/\s+/).filter(Boolean).length;
}

function hasEnoughWords(raw: string | null | undefined, minWords: number): boolean {
    return countWords(raw) >= minWords;
}

function isCanonicalForInternalPath(
    canonicalUrl: string | null | undefined,
    internalPath: string
): boolean {
    const normalizedCanonical = normalizeInternalCanonicalPath(canonicalUrl || undefined);
    return normalizedCanonical === '/' || normalizedCanonical === internalPath;
}

function dedupeBySlug<T extends BaseItemRow>(items: T[]): T[] {
    const seen = new Set<string>();
    const deduped: T[] = [];
    for (const item of items) {
        const key = item.slug.trim().toLowerCase();
        if (!key || seen.has(key)) {
            continue;
        }
        seen.add(key);
        deduped.push(item);
    }
    return deduped;
}

async function applySlugTranslations(
    items: BaseItemRow[],
    locale: Locale,
    entityType: 'staff' | 'news' | 'procedures' | 'patient_content'
): Promise<BaseItemRow[]> {
    if (locale === 'pl' || items.length === 0) {
        return items;
    }

    const ids = items.map((item) => item.id);
    const { rows } = await query<TranslationRow>(
        `SELECT entity_id, value
         FROM content_translations
         WHERE entity_type = $1
           AND lang = $2
           AND field_name = 'slug'
           AND entity_id = ANY($3)`,
        [entityType, locale, ids]
    );

    const translations = new Map<number, string>();
    for (const row of rows) {
        const value = String(row.value || '').trim();
        if (value.length > 0) {
            translations.set(Number(row.entity_id), value);
        }
    }

    return items.map((item) => ({
        ...item,
        slug: translations.get(item.id) || item.slug,
    }));
}

async function loadProcedures(locale: Locale) {
    const { rows } = await query<ProcedureItemRow>(
        `SELECT id, slug, updated_at, canonical_url, description, detailed_description
         FROM procedures
         WHERE is_active = 1
           AND COALESCE(is_archived, 0) = 0
           AND slug IS NOT NULL
           AND TRIM(slug) <> ''
         ORDER BY order_index ASC, name ASC`
    );

    const indexWorthyRows = rows.filter((item) => {
        const matchesCanonical = isCanonicalForInternalPath(
            item.canonical_url,
            `/procedures/${item.slug}`
        );
        const textSource = `${item.description || ''} ${item.detailed_description || ''}`.trim();
        return matchesCanonical && hasEnoughWords(textSource, MIN_PROCEDURE_WORDS);
    });

    const translated = await applySlugTranslations(indexWorthyRows, locale, 'procedures');
    return dedupeBySlug(translated);
}

async function loadNews(locale: Locale) {
    const { rows } = await query<NewsItemRow>(
        `SELECT id, slug, updated_at, excerpt, content
         FROM news
         WHERE is_published = 1
           AND slug IS NOT NULL
           AND TRIM(slug) <> ''
         ORDER BY published_at DESC NULLS LAST, updated_at DESC`
    );

    const indexWorthyRows = rows.filter((item) => {
        const textSource = `${item.excerpt || ''} ${item.content || ''}`.trim();
        return hasEnoughWords(textSource, MIN_NEWS_WORDS);
    });

    const translated = await applySlugTranslations(indexWorthyRows, locale, 'news');
    return dedupeBySlug(translated);
}

async function loadPatients(locale: Locale) {
    const { rows } = await query<PatientItemRow>(
        `SELECT id, slug, updated_at, summary, content
         FROM patient_content
         WHERE is_published = 1
           AND slug IS NOT NULL
           AND TRIM(slug) <> ''
         ORDER BY order_index ASC, updated_at DESC`
    );

    const indexWorthyRows = rows.filter((item) => {
        const textSource = `${item.summary || ''} ${item.content || ''}`.trim();
        return hasEnoughWords(textSource, MIN_PATIENT_WORDS);
    });

    const translated = await applySlugTranslations(indexWorthyRows, locale, 'patient_content');
    return dedupeBySlug(translated);
}

async function loadStaff(locale: Locale) {
    const { rows } = await query<StaffItemRow>(
        `SELECT id, slug, updated_at, canonical_url, bio
         FROM staff
         WHERE is_active = 1
           AND slug IS NOT NULL
           AND TRIM(slug) <> ''
         ORDER BY order_index ASC, name ASC`
    );

    const indexWorthyRows = rows.filter((item) => {
        const matchesCanonical = isCanonicalForInternalPath(
            item.canonical_url,
            `/team/${item.slug}`
        );
        return matchesCanonical && hasEnoughWords(item.bio, MIN_STAFF_WORDS);
    });

    const translated = await applySlugTranslations(indexWorthyRows, locale, 'staff');
    return dedupeBySlug(translated);
}

function urlTag(
    siteUrl: string,
    loc: string,
    lastmod: string,
    priority: string,
    changefreq = 'weekly',
    hreflangXml?: string
): string {
    const links = hreflangXml && hreflangXml.length > 0 ? `\n${hreflangXml}` : '';
    return `  <url>\n    <loc>${siteUrl}${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>${links}\n  </url>`;
}

export async function buildLocaleSitemapXml(locale: Locale): Promise<string> {
    const [procedures, news, patients, staff] = await Promise.all([
        loadProcedures(locale),
        loadNews(locale),
        loadPatients(locale),
        loadStaff(locale),
    ]);

    const today = new Date().toISOString().split('T')[0];
    const siteUrl = getSiteUrlForLocale(locale);

    const urls: string[] = [
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/', locale),
            today,
            '1.0',
            'weekly',
            buildSitemapHreflangXml('/')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/news', locale),
            today,
            '0.9',
            'weekly',
            buildSitemapHreflangXml('/news')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/procedures', locale),
            today,
            '0.95',
            'weekly',
            buildSitemapHreflangXml('/procedures')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/patients', locale),
            today,
            '0.9',
            'weekly',
            buildSitemapHreflangXml('/patients')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/team', locale),
            today,
            '0.9',
            'weekly',
            buildSitemapHreflangXml('/team')
        ),
    ];

    for (const item of news) {
        const itemDate = new Date(item.updated_at).toISOString().split('T')[0];
        urls.push(
            urlTag(
                siteUrl,
                toLocalePrefixedPath(`/news/${item.slug}`, locale),
                itemDate,
                '0.75',
                'monthly',
                buildSitemapHreflangXml(`/news/${item.slug}`)
            )
        );
    }

    for (const item of procedures) {
        const itemDate = new Date(item.updated_at).toISOString().split('T')[0];
        urls.push(
            urlTag(
                siteUrl,
                toLocalePrefixedPath(`/procedures/${item.slug}`, locale),
                itemDate,
                '0.8',
                'monthly',
                buildSitemapHreflangXml(`/procedures/${item.slug}`)
            )
        );
    }

    for (const item of patients) {
        const itemDate = new Date(item.updated_at).toISOString().split('T')[0];
        urls.push(
            urlTag(
                siteUrl,
                toLocalePrefixedPath(`/patients/${item.slug}`, locale),
                itemDate,
                '0.7',
                'monthly',
                buildSitemapHreflangXml(`/patients/${item.slug}`)
            )
        );
    }

    for (const item of staff) {
        const itemDate = new Date(item.updated_at).toISOString().split('T')[0];
        urls.push(
            urlTag(
                siteUrl,
                toLocalePrefixedPath(`/team/${item.slug}`, locale),
                itemDate,
                '0.8',
                'monthly',
                buildSitemapHreflangXml(`/team/${item.slug}`)
            )
        );
    }

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>`;
}
