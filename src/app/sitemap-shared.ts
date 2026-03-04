import { query } from '@/db/drizzle';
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
    changefreq = 'weekly'
): string {
    return `  <url>\n    <loc>${siteUrl}${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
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
        urlTag(siteUrl, withLocalePath(locale, '/'), today, '1.0'),
        urlTag(siteUrl, withLocalePath(locale, '/news'), today, '0.9'),
        urlTag(siteUrl, withLocalePath(locale, '/procedures'), today, '0.95'),
        urlTag(siteUrl, withLocalePath(locale, '/patients'), today, '0.9'),
        urlTag(siteUrl, withLocalePath(locale, '/team'), today, '0.9'),
    ];

    for (const item of news) {
        urls.push(
            urlTag(
                siteUrl,
                withLocalePath(locale, `/news/${item.slug}`),
                new Date(item.updated_at).toISOString().split('T')[0],
                '0.75',
                'monthly'
            )
        );
    }

    for (const item of procedures) {
        urls.push(
            urlTag(
                siteUrl,
                withLocalePath(locale, `/procedures/${item.slug}`),
                new Date(item.updated_at).toISOString().split('T')[0],
                '0.8',
                'monthly'
            )
        );
    }

    for (const item of patients) {
        urls.push(
            urlTag(
                siteUrl,
                withLocalePath(locale, `/patients/${item.slug}`),
                new Date(item.updated_at).toISOString().split('T')[0],
                '0.7',
                'monthly'
            )
        );
    }

    for (const item of staff) {
        urls.push(
            urlTag(
                siteUrl,
                withLocalePath(locale, `/team/${item.slug}`),
                new Date(item.updated_at).toISOString().split('T')[0],
                '0.8',
                'monthly'
            )
        );
    }

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
}
