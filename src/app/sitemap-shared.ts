import { query } from '@/db/drizzle';
import { buildSitemapHreflangXml, toLocalePrefixedPath } from '@/lib/localePublicPaths';
import { getSiteUrlForLocale } from '@/lib/seoConfig';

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
