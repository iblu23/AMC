import type { MetadataRoute } from 'next';
import { getSiteUrlForLocale } from '@/lib/seoConfig';
import { loadRobotsTxtConfig } from '@/lib/globalSeoConfig.server';

/**
 * Dynamic robots.txt handler.
 *
 * Reads the admin-authored `robots_txt_config` blob from `site_settings`
 * (via `loadRobotsTxtConfig`). If the admin has configured rules, they
 * take priority. The hardcoded fallback below kicks in when the DB row
 * is missing so deploys never render an empty robots.txt.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
    const primarySiteUrl = getSiteUrlForLocale('pl');
    const germanSiteUrl = getSiteUrlForLocale('de');
    const enSiteUrl = getSiteUrlForLocale('en');

    const sitemapUrls: string[] = [];
    const seenSitemaps = new Set<string>();
    for (const entry of [
        `${primarySiteUrl}/sitemap.xml`,
        `${primarySiteUrl}/sitemap-international.xml`,
        `${primarySiteUrl}/sitemap-pl.xml`,
        `${enSiteUrl}/sitemap-en.xml`,
        `${germanSiteUrl}/sitemap-de.xml`,
        `${primarySiteUrl}/procedures-sitemap.xml`,
        `${primarySiteUrl}/local-seo-sitemap.xml`,
        `${primarySiteUrl}/staff-sitemap.xml`,
        `${primarySiteUrl}/image-sitemap.xml`,
        `${primarySiteUrl}/news-sitemap.xml`,
        `${primarySiteUrl}/video-sitemap.xml`,
    ]) {
        if (!seenSitemaps.has(entry)) {
            seenSitemaps.add(entry);
            sitemapUrls.push(entry);
        }
    }

    // Try admin-authored overrides first — they always win when valid.
    try {
        const adminConfig = await loadRobotsTxtConfig();
        const adminHasRules = adminConfig.rules.length > 0;
        const adminHasSitemaps = adminConfig.sitemaps.length > 0;

        if (adminHasRules) {
            return {
                rules: adminConfig.rules.map((r) => ({
                    userAgent: r.userAgent,
                    allow: r.allow.length > 0 ? r.allow : undefined,
                    disallow: r.disallow.length > 0 ? r.disallow : undefined,
                    ...(r.crawlDelay != null ? { crawlDelay: r.crawlDelay } : {}),
                })),
                sitemap: adminHasSitemaps ? adminConfig.sitemaps : sitemapUrls,
                host: adminConfig.host || primarySiteUrl,
            };
        }
    } catch {
        /* fall through to hardcoded defaults */
    }

    // Hardcoded fallback — mirrors the previous static implementation.
    return {
        rules: [
            {
                userAgent: '*',
                allow: [
                    '/',
                    '/sitemap.xml',
                    '/sitemap-international.xml',
                    '/sitemap-en.xml',
                    '/sitemap-pl.xml',
                    '/sitemap-de.xml',
                    '/procedures-sitemap.xml',
                    '/local-seo-sitemap.xml',
                    '/staff-sitemap.xml',
                    '/image-sitemap.xml',
                    '/news-sitemap.xml',
                    '/video-sitemap.xml',
                    '/api/sitemap/index',
                    '/api/sitemap/news',
                    '/api/sitemap/patients',
                ],
                disallow: ['/admin', '/admin/*', '/api/*', '/theme-editor', '/api-demo'],
            },
            {
                userAgent: 'Googlebot',
                allow: [
                    '/',
                    '/sitemap.xml',
                    '/sitemap-international.xml',
                    '/sitemap-en.xml',
                    '/sitemap-pl.xml',
                    '/sitemap-de.xml',
                    '/procedures-sitemap.xml',
                    '/local-seo-sitemap.xml',
                    '/staff-sitemap.xml',
                    '/image-sitemap.xml',
                    '/news-sitemap.xml',
                    '/video-sitemap.xml',
                    '/api/sitemap/index',
                    '/api/sitemap/news',
                    '/api/sitemap/patients',
                ],
                disallow: ['/admin', '/admin/*', '/api/*'],
            },
            {
                userAgent: 'Bingbot',
                allow: [
                    '/',
                    '/sitemap.xml',
                    '/sitemap-international.xml',
                    '/sitemap-en.xml',
                    '/sitemap-pl.xml',
                    '/sitemap-de.xml',
                    '/procedures-sitemap.xml',
                    '/local-seo-sitemap.xml',
                    '/staff-sitemap.xml',
                    '/image-sitemap.xml',
                    '/news-sitemap.xml',
                    '/video-sitemap.xml',
                    '/api/sitemap/index',
                    '/api/sitemap/news',
                    '/api/sitemap/patients',
                ],
                disallow: ['/admin', '/admin/*', '/api/*'],
            },
            {
                userAgent: ['Twitterbot', 'facebookexternalhit', 'LinkedInBot'],
                allow: '/',
            },
        ],
        sitemap: sitemapUrls,
        host: primarySiteUrl,
    };
}
