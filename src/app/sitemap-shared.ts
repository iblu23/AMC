import { query } from '@/db/drizzle';
import {
    getSiteUrlForLocale,
    X_DEFAULT_SITE_URL,
    LOCALE_MAP,
    SUPPORTED_LANGUAGES,
} from '@/lib/seoConfig';

export const SITE_URL = getSiteUrlForLocale('pl');

type Locale = 'en' | 'pl' | 'de';

interface BaseItemRow {
    id: number;
    slug: string;
    updated_at: string;
}

interface TranslationRow {
    entity_id: number;
    value: string;
}

function withLocalePath(locale: Locale, path: string): string {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `/${locale}${cleanPath}`;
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
    const { rows } = await query<BaseItemRow>(
        `SELECT id, slug, updated_at
         FROM procedures
         WHERE is_active = 1
         ORDER BY order_index ASC, name ASC`
    );
    return applySlugTranslations(rows, locale, 'procedures');
}

async function loadNews(locale: Locale) {
    const { rows } = await query<BaseItemRow>(
        `SELECT id, slug, updated_at
         FROM news
         WHERE is_published = 1
         ORDER BY published_at DESC NULLS LAST, updated_at DESC`
    );
    return applySlugTranslations(rows, locale, 'news');
}

async function loadPatients(locale: Locale) {
    const { rows } = await query<BaseItemRow>(
        `SELECT id, slug, updated_at
         FROM patient_content
         WHERE is_published = 1
         ORDER BY order_index ASC, updated_at DESC`
    );
    return applySlugTranslations(rows, locale, 'patient_content');
}

async function loadStaff(locale: Locale) {
    const { rows } = await query<BaseItemRow>(
        `SELECT id, slug, updated_at
         FROM staff
         WHERE is_active = 1
           AND slug IS NOT NULL
           AND TRIM(slug) <> ''
         ORDER BY order_index ASC, name ASC`
    );
    return applySlugTranslations(rows, locale, 'staff');
}

function urlTag(
    siteUrl: string,
    loc: string,
    lastmod: string,
    priority: string,
    changefreq = 'weekly',
    hreflangLinks: string[] = []
): string {
    const links = hreflangLinks.length > 0 ? `\n${hreflangLinks.join('\n')}` : '';
    return `  <url>\n    <loc>${siteUrl}${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>${links}\n  </url>`;
}

/**
 * Build xhtml:link hreflang elements for a given path across all locales.
 * Google recommends including these in sitemaps for international sites.
 * @see https://developers.google.com/search/docs/specialty/international/localized-versions#sitemap
 */
function buildHreflangLinks(path: string): string[] {
    const links: string[] = [];

    for (const lang of SUPPORTED_LANGUAGES) {
        const hreflang = LOCALE_MAP[lang]?.hreflang ?? lang;
        const url = `${getSiteUrlForLocale(lang)}/${lang}${path}`;
        links.push(`    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${url}" />`);
    }

    // x-default always points to the primary (.com) domain with English locale
    const xDefaultUrl = `${X_DEFAULT_SITE_URL}/en${path}`;
    links.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${xDefaultUrl}" />`);

    return links;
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
            withLocalePath(locale, '/'),
            today,
            '1.0',
            'weekly',
            buildHreflangLinks('/')
        ),
        urlTag(
            siteUrl,
            withLocalePath(locale, '/news'),
            today,
            '0.9',
            'weekly',
            buildHreflangLinks('/news')
        ),
        urlTag(
            siteUrl,
            withLocalePath(locale, '/procedures'),
            today,
            '0.95',
            'weekly',
            buildHreflangLinks('/procedures')
        ),
        urlTag(
            siteUrl,
            withLocalePath(locale, '/patients'),
            today,
            '0.9',
            'weekly',
            buildHreflangLinks('/patients')
        ),
        urlTag(
            siteUrl,
            withLocalePath(locale, '/team'),
            today,
            '0.9',
            'weekly',
            buildHreflangLinks('/team')
        ),
    ];

    for (const item of news) {
        const itemDate = new Date(item.updated_at).toISOString().split('T')[0];
        urls.push(
            urlTag(
                siteUrl,
                withLocalePath(locale, `/news/${item.slug}`),
                itemDate,
                '0.75',
                'monthly',
                buildHreflangLinks(`/news/${item.slug}`)
            )
        );
    }

    for (const item of procedures) {
        const itemDate = new Date(item.updated_at).toISOString().split('T')[0];
        urls.push(
            urlTag(
                siteUrl,
                withLocalePath(locale, `/procedures/${item.slug}`),
                itemDate,
                '0.8',
                'monthly',
                buildHreflangLinks(`/procedures/${item.slug}`)
            )
        );
    }

    for (const item of patients) {
        const itemDate = new Date(item.updated_at).toISOString().split('T')[0];
        urls.push(
            urlTag(
                siteUrl,
                withLocalePath(locale, `/patients/${item.slug}`),
                itemDate,
                '0.7',
                'monthly',
                buildHreflangLinks(`/patients/${item.slug}`)
            )
        );
    }

    for (const item of staff) {
        const itemDate = new Date(item.updated_at).toISOString().split('T')[0];
        urls.push(
            urlTag(
                siteUrl,
                withLocalePath(locale, `/team/${item.slug}`),
                itemDate,
                '0.8',
                'monthly',
                buildHreflangLinks(`/team/${item.slug}`)
            )
        );
    }

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>`;
}
