import { query } from '@/db/drizzle';
import {
    buildLocalizedAbsoluteUrl,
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
    title?: string | null;
    published_at?: string | null;
    image_url?: string | null;
}

interface PatientItemRow extends BaseItemRow {
    summary: string | null;
    content: string | null;
    image_url?: string | null;
}

interface StaffItemRow extends BaseItemRow {
    canonical_url: string | null;
    bio: string | null;
    image_url?: string | null;
    name?: string | null;
}

interface LocationItemRow extends BaseItemRow {
    name: string | null;
    is_active: number;
}

interface ProcedureImageRow extends BaseItemRow {
    image_url: string | null;
    name: string | null;
}

interface PatientImageRow extends BaseItemRow {
    image_url: string | null;
    title: string | null;
}

interface TranslationRow {
    entity_id: number;
    value: string;
}

const MIN_PROCEDURE_WORDS = 80;
const MIN_NEWS_WORDS = 120;
const MIN_PATIENT_WORDS = 80;
const MIN_STAFF_WORDS = 35;
const MIN_CONTENT_LOCATION_WORDS = 80;
const MAX_LOCATION_URLS_PER_PROCEDURE = 12;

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
        `SELECT id, slug, updated_at, excerpt, content, title, published_at, image_url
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
        `SELECT id, slug, updated_at, summary, content, image_url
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
        `SELECT id, slug, updated_at, canonical_url, bio, image_url, name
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

async function loadLocations() {
    const { rows } = await query<LocationItemRow>(
        `SELECT id, slug, updated_at, name, is_active
         FROM locations
         WHERE is_active = 1
           AND slug IS NOT NULL
           AND TRIM(slug) <> ''
         ORDER BY name ASC`
    );
    return dedupeBySlug(rows);
}

interface ContentLocationItemRow {
    procedure_id: number;
    procedure_slug: string;
    location_slug: string;
    updated_at: string;
    canonical_url: string | null;
    content_source: string | null;
}

async function loadContentLocations(locale: Locale): Promise<ContentLocationItemRow[]> {
    const { rows } = await query<ContentLocationItemRow>(
        `SELECT p.id              AS procedure_id,
                p.slug            AS procedure_slug,
                l.slug            AS location_slug,
                cl.updated_at,
                cl.canonical_url,
                TRIM(CONCAT_WS(' ', cl.description_variant, cl.content_variant, cl.ai_generated_content))
                                  AS content_source
         FROM content_locations cl
         JOIN procedures p ON p.id = cl.entity_id AND cl.entity_type = 'procedure'
         JOIN locations l ON l.id = cl.location_id
         WHERE p.is_active = 1
           AND COALESCE(p.is_archived, 0) = 0
           AND l.is_active = 1
           AND COALESCE(cl.is_deleted, 0) = 0
           AND COALESCE(cl.is_published, 1) = 1
           AND (cl.robots_directives IS NULL OR LOWER(cl.robots_directives) NOT LIKE '%noindex%')
           AND (cl.is_canonical = 1 OR cl.canonical_url IS NULL OR TRIM(cl.canonical_url) = '')
         ORDER BY cl.updated_at DESC`
    );

    // Apply quality + canonical filters using the base (Polish) slug
    const seenPaths = new Set<string>();
    const perProcedureCount = new Map<string, number>();
    const eligible: ContentLocationItemRow[] = [];

    for (const row of rows) {
        const internalPath = `/procedures/${row.procedure_slug}/${row.location_slug}`;
        if (!isCanonicalForInternalPath(row.canonical_url, internalPath)) continue;
        if (!hasEnoughWords(row.content_source, MIN_CONTENT_LOCATION_WORDS)) continue;
        if (seenPaths.has(internalPath)) continue;
        const used = perProcedureCount.get(row.procedure_slug) ?? 0;
        if (used >= MAX_LOCATION_URLS_PER_PROCEDURE) continue;
        seenPaths.add(internalPath);
        perProcedureCount.set(row.procedure_slug, used + 1);
        eligible.push(row);
    }

    // Translate procedure slugs for non-Polish locales
    if (locale !== 'pl' && eligible.length > 0) {
        const ids = [...new Set(eligible.map((r) => r.procedure_id))];
        const { rows: translationRows } = await query<TranslationRow>(
            `SELECT entity_id, value
             FROM content_translations
             WHERE entity_type = 'procedures'
               AND lang = $1
               AND field_name = 'slug'
               AND entity_id = ANY($2)`,
            [locale, ids]
        );
        const translations = new Map<number, string>();
        for (const t of translationRows) {
            const v = String(t.value || '').trim();
            if (v) translations.set(Number(t.entity_id), v);
        }
        return eligible.map((row) => ({
            ...row,
            procedure_slug: translations.get(row.procedure_id) ?? row.procedure_slug,
        }));
    }

    return eligible;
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

function xmlEscape(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&apos;');
}

export async function buildLocaleSitemapXml(locale: Locale): Promise<string> {
    const [
        proceduresResult,
        newsResult,
        patientsResult,
        staffResult,
        locationsResult,
        contentLocationsResult,
    ] = await Promise.allSettled([
        loadProcedures(locale),
        loadNews(locale),
        loadPatients(locale),
        loadStaff(locale),
        loadLocations(),
        loadContentLocations(locale),
    ]);

    const procedures = proceduresResult.status === 'fulfilled' ? proceduresResult.value : [];
    const news = newsResult.status === 'fulfilled' ? newsResult.value : [];
    const patients = patientsResult.status === 'fulfilled' ? patientsResult.value : [];
    const staff = staffResult.status === 'fulfilled' ? staffResult.value : [];
    const locations = locationsResult.status === 'fulfilled' ? locationsResult.value : [];
    const contentLocations =
        contentLocationsResult.status === 'fulfilled' ? contentLocationsResult.value : [];

    // Use the deployment date for static pages so Google doesn't re-crawl them daily.
    // Set NEXT_PUBLIC_DEPLOYMENT_DATE=YYYY-MM-DD in your build environment (e.g. Vercel).
    const staticLastmod =
        process.env.NEXT_PUBLIC_DEPLOYMENT_DATE || new Date().toISOString().split('T')[0];
    const siteUrl = getSiteUrlForLocale(locale);

    const urls: string[] = [
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/', locale),
            staticLastmod,
            '1.0',
            'weekly',
            buildSitemapHreflangXml('/')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/news', locale),
            staticLastmod,
            '0.9',
            'weekly',
            buildSitemapHreflangXml('/news')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/procedures', locale),
            staticLastmod,
            '0.95',
            'weekly',
            buildSitemapHreflangXml('/procedures')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/patients', locale),
            staticLastmod,
            '0.9',
            'weekly',
            buildSitemapHreflangXml('/patients')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/team', locale),
            staticLastmod,
            '0.9',
            'weekly',
            buildSitemapHreflangXml('/team')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/konsultacja', locale),
            staticLastmod,
            '0.9',
            'weekly',
            buildSitemapHreflangXml('/konsultacja')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/nasze-centrum', locale),
            staticLastmod,
            '0.8',
            'monthly',
            buildSitemapHreflangXml('/nasze-centrum')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/kontakt', locale),
            staticLastmod,
            '0.8',
            'weekly',
            buildSitemapHreflangXml('/kontakt')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/cennik', locale),
            staticLastmod,
            '0.85',
            'weekly',
            buildSitemapHreflangXml('/cennik')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/galeria', locale),
            staticLastmod,
            '0.7',
            'monthly',
            buildSitemapHreflangXml('/galeria')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/medical-travel', locale),
            staticLastmod,
            '0.85',
            'weekly',
            buildSitemapHreflangXml('/medical-travel')
        ),
        // International satellite pages — live at [locale]/(marketing)/, covered per locale.
        // Removed from internationalMarkets.ts where they pointed to non-existent root URLs.
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/international-plastic-surgery-poland', locale),
            staticLastmod,
            '0.85',
            'weekly',
            buildSitemapHreflangXml('/international-plastic-surgery-poland')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/plastic-surgery-germany-patients', locale),
            staticLastmod,
            '0.85',
            'weekly',
            buildSitemapHreflangXml('/plastic-surgery-germany-patients')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/plastic-surgery-uk-patients', locale),
            staticLastmod,
            '0.85',
            'weekly',
            buildSitemapHreflangXml('/plastic-surgery-uk-patients')
        ),
        urlTag(
            siteUrl,
            toLocalePrefixedPath('/plastic-surgery-usa-patients', locale),
            staticLastmod,
            '0.85',
            'weekly',
            buildSitemapHreflangXml('/plastic-surgery-usa-patients')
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

    for (const item of contentLocations) {
        const itemDate = new Date(item.updated_at).toISOString().split('T')[0];
        const internalPath = `/procedures/${item.procedure_slug}/${item.location_slug}`;
        urls.push(
            urlTag(
                siteUrl,
                toLocalePrefixedPath(internalPath, locale),
                itemDate,
                '0.6',
                'monthly',
                buildSitemapHreflangXml(internalPath)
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

    for (const item of locations) {
        const itemDate = new Date(item.updated_at).toISOString().split('T')[0];
        urls.push(
            urlTag(
                siteUrl,
                toLocalePrefixedPath(`/locations/${item.slug}`, locale),
                itemDate,
                '0.75',
                'weekly',
                buildSitemapHreflangXml(`/locations/${item.slug}`)
            )
        );
    }

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>`;
}

export async function countRecentNewsForNewsSitemap(): Promise<number> {
    const { rows } = await query<{ count: string }>(
        `SELECT COUNT(*)::text AS count
         FROM news
         WHERE is_published = 1
           AND published_at IS NOT NULL
           AND published_at >= NOW() - INTERVAL '48 hours'`
    );
    return Number(rows[0]?.count ?? 0);
}

export async function countImageSitemapEntries(): Promise<number> {
    const { rows } = await query<{ count: string }>(
        `SELECT (
            (SELECT COUNT(*) FROM procedures WHERE is_active = 1 AND image_url IS NOT NULL AND TRIM(image_url) <> '') +
            (SELECT COUNT(*) FROM news WHERE is_published = 1 AND image_url IS NOT NULL AND TRIM(image_url) <> '') +
            (SELECT COUNT(*) FROM staff WHERE is_active = 1 AND image_url IS NOT NULL AND TRIM(image_url) <> '') +
            (SELECT COUNT(*) FROM patient_content WHERE is_published = 1 AND image_url IS NOT NULL AND TRIM(image_url) <> '')
         )::text AS count`
    );
    return Number(rows[0]?.count ?? 0);
}

export async function buildNewsSitemapXml(): Promise<string> {
    const recentWindow = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const publicationName = 'Art Medical Center';
    const urls: string[] = [];

    for (const locale of ['pl', 'en', 'de'] as const) {
        const { rows } = await query<NewsItemRow>(
            `SELECT id, slug, updated_at, title, published_at, excerpt, content, image_url
             FROM news
             WHERE is_published = 1
               AND published_at IS NOT NULL
               AND published_at >= $1
               AND slug IS NOT NULL
               AND TRIM(slug) <> ''
             ORDER BY published_at DESC, updated_at DESC`,
            [recentWindow]
        );

        const translated = await applySlugTranslations(rows, locale, 'news');
        for (const item of dedupeBySlug(translated as NewsItemRow[])) {
            const loc = `${getSiteUrlForLocale(locale)}${toLocalePrefixedPath(`/news/${item.slug}`, locale)}`;
            const publishedAt = new Date(item.published_at || item.updated_at).toISOString();
            urls.push(`  <url>\n    <loc>${xmlEscape(loc)}</loc>\n    <news:news>\n      <news:publication>\n        <news:name>${xmlEscape(publicationName)}</news:name>\n        <news:language>${locale}</news:language>\n      </news:publication>\n      <news:publication_date>${publishedAt}</news:publication_date>\n      <news:title>${xmlEscape(String(item.title || item.slug))}</news:title>\n    </news:news>\n    <lastmod>${publishedAt}</lastmod>\n  </url>`);
        }
    }

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>`;
}

export async function countVideoSitemapEntries(): Promise<number> {
    const { rows } = await query<{ count: string }>(
        `SELECT (
            (SELECT COUNT(*) FROM procedure_media_assets WHERE media_type = 'video' AND status = 'active' AND url IS NOT NULL AND TRIM(url) <> '') +
            (SELECT COUNT(*) FROM location_testimonials WHERE is_published = 1 AND video_url IS NOT NULL AND TRIM(video_url) <> '')
         )::text AS count`
    );
    return Number(rows[0]?.count ?? 0);
}

interface VideoAssetRow {
    procedure_slug: string;
    procedure_name: string;
    url: string;
    poster_url: string | null;
    duration_seconds: number | null;
    original_name: string | null;
    updated_at: string;
}

interface TestimonialVideoRow {
    location_slug: string;
    patient_name: string;
    procedure_name: string | null;
    video_url: string;
    updated_at: string;
}

export async function buildVideoSitemapXml(): Promise<string> {
    const [assetResult, testimonialResult] = await Promise.allSettled([
        query<VideoAssetRow>(
            `SELECT p.slug AS procedure_slug, p.name AS procedure_name,
                    pma.url, pma.poster_url, pma.duration_seconds, pma.original_name, pma.updated_at
             FROM procedure_media_assets pma
             JOIN procedures p ON p.id = pma.procedure_id
             WHERE pma.media_type = 'video'
               AND pma.status = 'active'
               AND pma.url IS NOT NULL AND TRIM(pma.url) <> ''
               AND p.is_active = 1
             ORDER BY pma.updated_at DESC`
        ),
        query<TestimonialVideoRow>(
            `SELECT l.slug AS location_slug, lt.patient_name, lt.procedure_name,
                    lt.video_url, lt.updated_at
             FROM location_testimonials lt
             JOIN locations l ON l.id = lt.location_id
             WHERE lt.is_published = 1
               AND lt.video_url IS NOT NULL AND TRIM(lt.video_url) <> ''
               AND l.is_active = 1
             ORDER BY lt.updated_at DESC`
        ),
    ]);

    const assetRows = assetResult.status === 'fulfilled' ? assetResult.value.rows : [];
    const testimonialRows = testimonialResult.status === 'fulfilled' ? testimonialResult.value.rows : [];

    const plSiteUrl = getSiteUrlForLocale('pl');
    const urls: string[] = [];

    for (const row of assetRows) {
        const loc = `${plSiteUrl}${toLocalePrefixedPath(`/procedures/${row.procedure_slug}`, 'pl')}`;
        const title = xmlEscape(row.original_name || row.procedure_name || row.procedure_slug);
        const thumbnail = `\n      <video:thumbnail_loc>${xmlEscape(row.poster_url || `${plSiteUrl}/og-logo-card.png`)}</video:thumbnail_loc>`;
        const duration = row.duration_seconds ? `\n      <video:duration>${row.duration_seconds}</video:duration>` : '';
        const pubDate = `\n      <video:publication_date>${new Date(row.updated_at).toISOString()}</video:publication_date>`;
        urls.push(`  <url>\n    <loc>${xmlEscape(loc)}</loc>\n    <video:video>\n      <video:content_loc>${xmlEscape(row.url)}</video:content_loc>\n      <video:title>${title}</video:title>\n      <video:description>${xmlEscape(`${row.procedure_name} - Art Medical Center`)}</video:description>${thumbnail}${duration}${pubDate}\n      <video:family_friendly>yes</video:family_friendly>\n      <video:requires_subscription>no</video:requires_subscription>\n      <video:uploader info="${xmlEscape(plSiteUrl)}">Art Medical Center</video:uploader>\n    </video:video>\n  </url>`);
    }

    for (const row of testimonialRows) {
        const loc = `${plSiteUrl}${toLocalePrefixedPath(`/locations/${row.location_slug}`, 'pl')}`;
        const title = xmlEscape(`${row.patient_name} - ${row.procedure_name || 'Testimonial'}`);
        const testimonialPubDate = `\n      <video:publication_date>${new Date(row.updated_at).toISOString()}</video:publication_date>`;
        urls.push(`  <url>\n    <loc>${xmlEscape(loc)}</loc>\n    <video:video>\n      <video:content_loc>${xmlEscape(row.video_url)}</video:content_loc>\n      <video:title>${title}</video:title>\n      <video:description>${xmlEscape('Patient testimonial - Art Medical Center')}</video:description>\n      <video:thumbnail_loc>${xmlEscape(`${plSiteUrl}/og-logo-card.png`)}</video:thumbnail_loc>${testimonialPubDate}\n      <video:family_friendly>yes</video:family_friendly>\n      <video:requires_subscription>no</video:requires_subscription>\n      <video:uploader info="${xmlEscape(plSiteUrl)}">Art Medical Center</video:uploader>\n    </video:video>\n  </url>`);
    }

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n${urls.join('\n')}\n</urlset>`;
}

export async function buildImageSitemapXml(): Promise<string> {
    const procedureRowsPromise = query<ProcedureImageRow>(
        `SELECT id, slug, updated_at, image_url, name
         FROM procedures
         WHERE is_active = 1
           AND image_url IS NOT NULL
           AND TRIM(image_url) <> ''`
    );
    const newsRowsPromise = query<NewsItemRow>(
        `SELECT id, slug, updated_at, image_url, title, excerpt, content
         FROM news
         WHERE is_published = 1
           AND image_url IS NOT NULL
           AND TRIM(image_url) <> ''`
    );
    const staffRowsPromise = query<StaffItemRow>(
        `SELECT id, slug, updated_at, image_url, name, canonical_url, bio
         FROM staff
         WHERE is_active = 1
           AND image_url IS NOT NULL
           AND TRIM(image_url) <> ''`
    );
    const patientRowsPromise = query<PatientImageRow>(
        `SELECT id, slug, updated_at, image_url, title
         FROM patient_content
         WHERE is_published = 1
           AND image_url IS NOT NULL
           AND TRIM(image_url) <> ''`
    );

    const [procedureResult, newsResult, staffResult, patientResult] = await Promise.allSettled([
        procedureRowsPromise,
        newsRowsPromise,
        staffRowsPromise,
        patientRowsPromise,
    ]);

    const procedureRows = procedureResult.status === 'fulfilled' ? procedureResult.value.rows : [];
    const newsRows = newsResult.status === 'fulfilled' ? newsResult.value.rows : [];
    const staffRows = staffResult.status === 'fulfilled' ? staffResult.value.rows : [];
    const patientRows = patientResult.status === 'fulfilled' ? patientResult.value.rows : [];

    const urls: string[] = [];
    const plSiteUrl = getSiteUrlForLocale('pl');

    for (const item of procedureRows) {
        const procedureCaption = `${xmlEscape(String(item.name || item.slug))} procedure at Art Medical Center Szczecin`;
        urls.push(`  <url>\n    <loc>${xmlEscape(`${plSiteUrl}${toLocalePrefixedPath(`/procedures/${item.slug}`, 'pl')}`)}</loc>\n    <image:image>\n      <image:loc>${xmlEscape(String(item.image_url))}</image:loc>\n      <image:title>${xmlEscape(String(item.name || item.slug))}</image:title>\n      <image:caption>${procedureCaption}</image:caption>\n      <image:geo_location>Szczecin, Zachodniopomorskie, Poland</image:geo_location>\n    </image:image>\n  </url>`);
    }
    for (const item of newsRows) {
        const newsCaption = `${xmlEscape(String(item.title || item.slug))} – Art Medical Center`;
        urls.push(`  <url>\n    <loc>${xmlEscape(`${plSiteUrl}${toLocalePrefixedPath(`/news/${item.slug}`, 'pl')}`)}</loc>\n    <image:image>\n      <image:loc>${xmlEscape(String((item as NewsItemRow & { image_url?: string | null }).image_url || ''))}</image:loc>\n      <image:title>${xmlEscape(String(item.title || item.slug))}</image:title>\n      <image:caption>${newsCaption}</image:caption>\n      <image:geo_location>Szczecin, Zachodniopomorskie, Poland</image:geo_location>\n    </image:image>\n  </url>`);
    }
    for (const item of staffRows) {
        const staffCaption = `${xmlEscape(String(item.name || item.slug))} – medical specialist at Art Medical Center Szczecin`;
        urls.push(`  <url>\n    <loc>${xmlEscape(`${plSiteUrl}${toLocalePrefixedPath(`/team/${item.slug}`, 'pl')}`)}</loc>\n    <image:image>\n      <image:loc>${xmlEscape(String(item.image_url || ''))}</image:loc>\n      <image:title>${xmlEscape(String(item.name || item.slug))}</image:title>\n      <image:caption>${staffCaption}</image:caption>\n      <image:geo_location>Szczecin, Zachodniopomorskie, Poland</image:geo_location>\n    </image:image>\n  </url>`);
    }
    for (const item of patientRows) {
        const patientCaption = `${xmlEscape(String(item.title || item.slug))} – patient content at Art Medical Center Szczecin`;
        urls.push(`  <url>\n    <loc>${xmlEscape(`${plSiteUrl}${toLocalePrefixedPath(`/patients/${item.slug}`, 'pl')}`)}</loc>\n    <image:image>\n      <image:loc>${xmlEscape(String(item.image_url || ''))}</image:loc>\n      <image:title>${xmlEscape(String(item.title || item.slug))}</image:title>\n      <image:caption>${patientCaption}</image:caption>\n      <image:geo_location>Szczecin, Zachodniopomorskie, Poland</image:geo_location>\n    </image:image>\n  </url>`);
    }

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>`;
}

// ─── Procedures sitemap ──────────────────────────────────────────────────────

interface ProcedureSitemapRow {
    slug: string;
    updated_at: string;
    seo_score: number | null;
    canonical_url: string | null;
    description: string | null;
    detailed_description: string | null;
}

interface ContentLocationSitemapRow {
    procedure_slug: string;
    location_slug: string;
    updated_at: string;
    canonical_url: string | null;
    content_source: string | null;
}

const MIN_PROCEDURE_SITEMAP_WORDS = 80;
const MIN_LOCATION_SITEMAP_WORDS = 80;

function resolveMaxLocationUrlsPerProcedure(): number {
    const raw = Number(process.env.SITEMAP_MAX_LOCATION_URLS_PER_PROCEDURE || '');
    return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : MAX_LOCATION_URLS_PER_PROCEDURE;
}

export async function buildProceduresSitemapXml(): Promise<string> {
    const [proceduresResult, locationsResult] = await Promise.allSettled([
        query<ProcedureSitemapRow>(
            `SELECT slug, updated_at, seo_score, canonical_url, description, detailed_description
             FROM procedures
             WHERE is_active = 1
               AND COALESCE(is_archived, 0) = 0
               AND slug IS NOT NULL
               AND TRIM(slug) <> ''
             ORDER BY order_index ASC, name ASC`
        ),
        query<ContentLocationSitemapRow>(
            `SELECT p.slug AS procedure_slug,
                    l.slug AS location_slug,
                    cl.updated_at,
                    cl.canonical_url,
                    TRIM(CONCAT_WS(' ', cl.description_variant, cl.content_variant, cl.ai_generated_content))
                                      AS content_source
             FROM content_locations cl
             JOIN procedures p ON p.id = cl.entity_id AND cl.entity_type = 'procedure'
             JOIN locations l ON l.id = cl.location_id
             WHERE p.is_active = 1
               AND COALESCE(p.is_archived, 0) = 0
               AND l.is_active = 1
               AND COALESCE(cl.is_deleted, 0) = 0
               AND COALESCE(cl.is_published, 1) = 1
               AND (cl.robots_directives IS NULL OR LOWER(cl.robots_directives) NOT LIKE '%noindex%')
               AND (cl.is_canonical = 1 OR cl.canonical_url IS NULL OR TRIM(cl.canonical_url) = '')
             ORDER BY cl.updated_at DESC`
        ),
    ]);

    const procedures = proceduresResult.status === 'fulfilled' ? proceduresResult.value.rows : [];
    const contentLocations = locationsResult.status === 'fulfilled' ? locationsResult.value.rows : [];
    const staticLastmod =
        process.env.NEXT_PUBLIC_DEPLOYMENT_DATE || new Date().toISOString().split('T')[0];
    const maxPerProcedure = resolveMaxLocationUrlsPerProcedure();

    const eligibleProcedures = procedures.filter((row) => {
        const internalPath = `/procedures/${row.slug}`;
        const text = `${row.description || ''} ${row.detailed_description || ''}`.trim();
        return isCanonicalForInternalPath(row.canonical_url, internalPath) && hasEnoughWords(text, MIN_PROCEDURE_SITEMAP_WORDS);
    });

    const procedureEntries = eligibleProcedures.map((row) => {
        const lastmod = new Date(row.updated_at).toISOString().split('T')[0];
        const priority = row.seo_score && row.seo_score > 70 ? '0.8' : '0.7';
        const internalPath = `/procedures/${row.slug}`;
        const loc = xmlEscape(buildLocalizedAbsoluteUrl(internalPath, 'pl'));
        const hreflang = buildSitemapHreflangXml(internalPath);
        return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${priority}</priority>\n${hreflang}\n  </url>`;
    });

    const seenPaths = new Set<string>();
    const perProcedureCount = new Map<string, number>();
    const eligibleLocations: ContentLocationSitemapRow[] = [];

    for (const row of contentLocations) {
        const internalPath = `/procedures/${row.procedure_slug}/${row.location_slug}`;
        if (!isCanonicalForInternalPath(row.canonical_url, internalPath)) continue;
        if (!hasEnoughWords(row.content_source, MIN_LOCATION_SITEMAP_WORDS)) continue;
        if (seenPaths.has(internalPath)) continue;
        const used = perProcedureCount.get(row.procedure_slug) ?? 0;
        if (used >= maxPerProcedure) continue;
        seenPaths.add(internalPath);
        perProcedureCount.set(row.procedure_slug, used + 1);
        eligibleLocations.push(row);
    }

    const locationEntries = eligibleLocations.map((row) => {
        const lastmod = new Date(row.updated_at).toISOString().split('T')[0];
        const internalPath = `/procedures/${row.procedure_slug}/${row.location_slug}`;
        const loc = xmlEscape(buildLocalizedAbsoluteUrl(internalPath, 'pl'));
        const hreflang = buildSitemapHreflangXml(internalPath);
        return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n${hreflang}\n  </url>`;
    });

    const indexLoc = xmlEscape(buildLocalizedAbsoluteUrl('/procedures', 'pl'));
    const indexHreflang = buildSitemapHreflangXml('/procedures');

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n  <url>\n    <loc>${indexLoc}</loc>\n    <lastmod>${staticLastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.95</priority>\n${indexHreflang}\n  </url>\n${procedureEntries.join('\n')}\n${locationEntries.join('\n')}\n</urlset>`;
}

// ─── Staff sitemap ───────────────────────────────────────────────────────────

interface StaffSitemapRow {
    slug: string | null;
    updated_at: string;
    seo_score: number | null;
    bio: string | null;
    canonical_url: string | null;
}

const MIN_STAFF_SITEMAP_WORDS = 35;

export async function buildStaffSitemapXml(): Promise<string> {
    const { rows } = await query<StaffSitemapRow>(
        `SELECT slug, updated_at, seo_score, bio, canonical_url
         FROM staff
         WHERE is_active = 1
           AND slug IS NOT NULL
           AND TRIM(slug) <> ''
         ORDER BY order_index ASC, name ASC`
    );

    const eligible = rows.filter((row) => {
        const slug = String(row.slug);
        return (
            isCanonicalForInternalPath(row.canonical_url, `/team/${slug}`) &&
            hasEnoughWords(row.bio, MIN_STAFF_SITEMAP_WORDS)
        );
    });

    const staffEntries = eligible.map((row) => {
        const lastmod = new Date(row.updated_at).toISOString().split('T')[0];
        const slug = String(row.slug);
        const priority = row.seo_score && row.seo_score > 70 ? '0.8' : '0.7';
        const internalPath = `/team/${slug}`;
        const loc = xmlEscape(buildLocalizedAbsoluteUrl(internalPath, 'pl'));
        const hreflang = buildSitemapHreflangXml(internalPath);
        return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${priority}</priority>\n${hreflang}\n  </url>`;
    });

    const staticLastmod =
        process.env.NEXT_PUBLIC_DEPLOYMENT_DATE || new Date().toISOString().split('T')[0];
    const indexLoc = xmlEscape(buildLocalizedAbsoluteUrl('/team', 'pl'));
    const indexHreflang = buildSitemapHreflangXml('/team');

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n  <url>\n    <loc>${indexLoc}</loc>\n    <lastmod>${staticLastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.95</priority>\n${indexHreflang}\n  </url>\n${staffEntries.join('\n')}\n</urlset>`;
}
