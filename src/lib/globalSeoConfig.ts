/**
 * Global SEO defaults for the entire website. Persisted as a single JSON blob
 * in `site_settings` under the `global_seo_defaults` key. Consumed at SSR by
 * `src/app/layout.tsx` and by `generatePageMetadata` as the fallback set
 * beneath per-page overrides.
 *
 * The flow of precedence from lowest to highest:
 *   1. Hardcoded constants in `src/features/seo/services/seoConfig.ts` (`SEO_CONFIG`)
 *   2. `global_seo_defaults` from `site_settings` (this file)
 *   3. `page_seo_overrides` row for the specific page+locale
 *   4. Page-specific logic (slug, hreflang variants, dynamic DB content)
 */
export const GLOBAL_SEO_CONFIG_KEY = 'global_seo_defaults';

export interface GlobalSeoConfig {
    /** Default Open Graph image used when a page doesn't supply its own. */
    defaultOgImageUrl: string;
    /** Default Twitter card type (summary | summary_large_image). */
    defaultTwitterCard: string;
    /** Twitter site handle, e.g. "@amcszczecin". */
    twitterSite: string;
    /** Title template, e.g. "%s | Art Medical Center". */
    titleTemplate: string;
    /** Default keywords used as a fallback for pages without their own. */
    defaultKeywords: string;
    /** Google Search Console verification token. */
    googleSiteVerification: string;
    /** Bing Webmaster verification token. */
    bingSiteVerification: string;
    /** Yandex Webmaster verification token. */
    yandexSiteVerification: string;
    /**
     * Organization-level JSON-LD (schema.org `Organization` / `MedicalClinic`),
     * stored verbatim as a raw string. Injected into the root layout only when
     * it parses as valid JSON.
     */
    organizationSchemaJsonLd: string;
    /** Toggle: inject default BreadcrumbList JSON-LD on every page. */
    defaultBreadcrumbsEnabled: boolean;
    /** ISO timestamp of the last admin save. */
    updatedAt: string | null;
}

export function createEmptyGlobalSeoConfig(): GlobalSeoConfig {
    return {
        defaultOgImageUrl: '',
        defaultTwitterCard: 'summary_large_image',
        twitterSite: '',
        titleTemplate: '',
        defaultKeywords: '',
        googleSiteVerification: '',
        bingSiteVerification: '',
        yandexSiteVerification: '',
        organizationSchemaJsonLd: '',
        defaultBreadcrumbsEnabled: true,
        updatedAt: null,
    };
}

function str(value: unknown, max: number): string {
    if (typeof value !== 'string') return '';
    const t = value.trim();
    if (!t) return '';
    return t.length > max ? t.slice(0, max) : t;
}
function raw(value: unknown, max: number): string {
    if (value == null) return '';
    if (typeof value === 'string') return value.length > max ? value.slice(0, max) : value;
    try {
        const s = JSON.stringify(value, null, 2);
        return s.length > max ? s.slice(0, max) : s;
    } catch {
        return '';
    }
}
function bool(value: unknown, fallback: boolean): boolean {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    if (typeof value === 'string') {
        const v = value.trim().toLowerCase();
        if (v === 'true' || v === '1') return true;
        if (v === 'false' || v === '0') return false;
    }
    return fallback;
}

export function normalizeGlobalSeoConfig(input: unknown): GlobalSeoConfig {
    const base = createEmptyGlobalSeoConfig();
    if (!input || typeof input !== 'object' || Array.isArray(input)) return base;

    const s = input as Record<string, unknown>;
    base.defaultOgImageUrl = str(s.defaultOgImageUrl, 2_000);
    base.defaultTwitterCard = str(s.defaultTwitterCard, 40) || base.defaultTwitterCard;
    base.twitterSite = str(s.twitterSite, 80);
    base.titleTemplate = str(s.titleTemplate, 200);
    base.defaultKeywords = str(s.defaultKeywords, 600);
    base.googleSiteVerification = str(s.googleSiteVerification, 200);
    base.bingSiteVerification = str(s.bingSiteVerification, 200);
    base.yandexSiteVerification = str(s.yandexSiteVerification, 200);
    base.organizationSchemaJsonLd = raw(s.organizationSchemaJsonLd, 20_000);
    base.defaultBreadcrumbsEnabled = bool(s.defaultBreadcrumbsEnabled, true);
    if (typeof s.updatedAt === 'string' && s.updatedAt.trim()) {
        base.updatedAt = s.updatedAt.trim();
    }
    return base;
}

export function parseGlobalSchemaJsonLd(raw: string): unknown | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
        return JSON.parse(trimmed);
    } catch {
        return null;
    }
}

// ─── robots.txt config ──────────────────────────────────────────────────────────
export const ROBOTS_TXT_CONFIG_KEY = 'robots_txt_config';

export interface RobotsUserAgentRule {
    userAgent: string;
    allow: string[];
    disallow: string[];
    crawlDelay: number | null;
}

export interface RobotsTxtConfig {
    rules: RobotsUserAgentRule[];
    sitemaps: string[];
    host: string;
    /** Raw appended body (for advanced use — added verbatim after the rules). */
    customBody: string;
    updatedAt: string | null;
}

export function createDefaultRobotsTxtConfig(): RobotsTxtConfig {
    return {
        rules: [
            {
                userAgent: '*',
                allow: ['/'],
                disallow: ['/admin/', '/api/', '/_next/', '/dashboard/'],
                crawlDelay: null,
            },
        ],
        sitemaps: [],
        host: '',
        customBody: '',
        updatedAt: null,
    };
}

function arrStr(value: unknown, max: number): string[] {
    if (!Array.isArray(value)) return [];
    return value
        .map((v) => str(v, max))
        .filter((v) => v.length > 0);
}

export function normalizeRobotsTxtConfig(input: unknown): RobotsTxtConfig {
    const base = createDefaultRobotsTxtConfig();
    if (!input || typeof input !== 'object' || Array.isArray(input)) return base;
    const s = input as Record<string, unknown>;

    if (Array.isArray(s.rules)) {
        base.rules = s.rules
            .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object')
            .map((r) => ({
                userAgent: str(r.userAgent, 80) || '*',
                allow: arrStr(r.allow, 500),
                disallow: arrStr(r.disallow, 500),
                crawlDelay:
                    typeof r.crawlDelay === 'number' && Number.isFinite(r.crawlDelay)
                        ? Math.max(0, Math.min(86_400, Math.round(r.crawlDelay)))
                        : null,
            }))
            .slice(0, 32);
        if (base.rules.length === 0) {
            base.rules = createDefaultRobotsTxtConfig().rules;
        }
    }

    base.sitemaps = arrStr(s.sitemaps, 2_000).slice(0, 32);
    base.host = str(s.host, 300);
    base.customBody = typeof s.customBody === 'string' ? s.customBody.slice(0, 10_000) : '';
    if (typeof s.updatedAt === 'string' && s.updatedAt.trim()) {
        base.updatedAt = s.updatedAt.trim();
    }
    return base;
}

/** Render a `RobotsTxtConfig` into the canonical `robots.txt` body. */
export function renderRobotsTxt(cfg: RobotsTxtConfig): string {
    const lines: string[] = [];
    for (const rule of cfg.rules) {
        lines.push(`User-agent: ${rule.userAgent}`);
        for (const a of rule.allow) lines.push(`Allow: ${a}`);
        for (const d of rule.disallow) lines.push(`Disallow: ${d}`);
        if (rule.crawlDelay != null) lines.push(`Crawl-delay: ${rule.crawlDelay}`);
        lines.push('');
    }
    for (const sm of cfg.sitemaps) lines.push(`Sitemap: ${sm}`);
    if (cfg.host) lines.push(`Host: ${cfg.host}`);
    if (cfg.customBody.trim()) {
        lines.push('');
        lines.push(cfg.customBody.trim());
    }
    return lines.join('\n') + '\n';
}

// ─── sitemap config ─────────────────────────────────────────────────────────────
export const SITEMAP_CONFIG_KEY = 'sitemap_config';

export type SitemapSegment =
    | 'root'
    | 'pl'
    | 'en'
    | 'de'
    | 'international'
    | 'procedures'
    | 'staff'
    | 'news'
    | 'patients'
    | 'image-sitemap'
    | 'news-sitemap'
    | 'video-sitemap';

export const SITEMAP_SEGMENTS: readonly SitemapSegment[] = [
    'root',
    'pl',
    'en',
    'de',
    'international',
    'procedures',
    'staff',
    'news',
    'patients',
    'image-sitemap',
    'news-sitemap',
    'video-sitemap',
];

export type LastmodStrategy = 'updatedAt' | 'publishedAt' | 'now' | 'contentHash';
export const LASTMOD_STRATEGIES: readonly LastmodStrategy[] = ['updatedAt', 'publishedAt', 'now', 'contentHash'];

export type Changefreq = 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
export const CHANGEFREQ_VALUES: readonly Changefreq[] = ['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'];

export interface SitemapConfig {
    enabledSegments: SitemapSegment[];
    lastmodStrategy: LastmodStrategy;
    /** Map of pageKey → priority (0.0-1.0). */
    priorityOverrides: Record<string, number>;
    /** Map of segment → changefreq. */
    changefreqOverrides: Record<string, Changefreq>;
    /** Glob or regex patterns (prefix `/regex:/`) to exclude URLs from sitemaps. */
    excludePatterns: string[];
    /** Whether Bing IndexNow ping is enabled. */
    bingIndexNowEnabled: boolean;
    /** Bing IndexNow API key. */
    bingIndexNowApiKey: string;
    /** Whether the priority deprecation warning has been dismissed. */
    priorityWarningDismissed: boolean;
    updatedAt: string | null;
}

export function createDefaultSitemapConfig(): SitemapConfig {
    return {
        enabledSegments: [...SITEMAP_SEGMENTS],
        lastmodStrategy: 'updatedAt',
        priorityOverrides: {},
        changefreqOverrides: {},
        excludePatterns: [],
        bingIndexNowEnabled: false,
        bingIndexNowApiKey: '',
        priorityWarningDismissed: false,
        updatedAt: null,
    };
}

export function normalizeSitemapConfig(input: unknown): SitemapConfig {
    const base = createDefaultSitemapConfig();
    if (!input || typeof input !== 'object' || Array.isArray(input)) return base;
    const s = input as Record<string, unknown>;

    if (Array.isArray(s.enabledSegments)) {
        const filtered = s.enabledSegments
            .filter((v): v is SitemapSegment =>
                typeof v === 'string' &&
                (SITEMAP_SEGMENTS as readonly string[]).includes(v)
            );
        if (filtered.length > 0) base.enabledSegments = filtered;
    }
    if (
        typeof s.lastmodStrategy === 'string' &&
        (LASTMOD_STRATEGIES as readonly string[]).includes(s.lastmodStrategy)
    ) {
        base.lastmodStrategy = s.lastmodStrategy as LastmodStrategy;
    }
    if (s.priorityOverrides && typeof s.priorityOverrides === 'object') {
        const out: Record<string, number> = {};
        for (const [k, v] of Object.entries(s.priorityOverrides as Record<string, unknown>)) {
            const num = Number(v);
            if (!Number.isFinite(num)) continue;
            const clamped = Math.max(0, Math.min(1, num));
            out[k] = Math.round(clamped * 10) / 10;
        }
        base.priorityOverrides = out;
    }
    if (s.changefreqOverrides && typeof s.changefreqOverrides === 'object') {
        const out: Record<string, Changefreq> = {};
        for (const [k, v] of Object.entries(s.changefreqOverrides as Record<string, unknown>)) {
            if (typeof v === 'string' && (CHANGEFREQ_VALUES as readonly string[]).includes(v)) {
                out[k] = v as Changefreq;
            }
        }
        base.changefreqOverrides = out;
    }
    if (Array.isArray(s.excludePatterns)) {
        base.excludePatterns = s.excludePatterns
            .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
            .map((v) => v.trim())
            .slice(0, 100);
    }
    if (typeof s.bingIndexNowEnabled === 'boolean') {
        base.bingIndexNowEnabled = s.bingIndexNowEnabled;
    }
    if (typeof s.bingIndexNowApiKey === 'string') {
        base.bingIndexNowApiKey = s.bingIndexNowApiKey.trim().slice(0, 200);
    }
    if (typeof s.priorityWarningDismissed === 'boolean') {
        base.priorityWarningDismissed = s.priorityWarningDismissed;
    }
    if (typeof s.updatedAt === 'string' && s.updatedAt.trim()) {
        base.updatedAt = s.updatedAt.trim();
    }
    return base;
}
