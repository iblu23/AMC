import type { MetadataRoute } from 'next';
import { getSiteUrlForLocale } from '@/lib/seoConfig';

export default function robots(): MetadataRoute.Robots {
    const primarySiteUrl = getSiteUrlForLocale('pl');
    const germanSiteUrl = getSiteUrlForLocale('de');
    const enSiteUrl = getSiteUrlForLocale('en');

    /**
     * Build sitemap references for all configured origins.
     * When ccTLDs are active, each domain gets its own sitemap entry.
     * Deduplicates when all domains resolve to the same origin.
     */
    const sitemapUrls: string[] = [];
    const seenSitemaps = new Set<string>();

    for (const entry of [
        `${primarySiteUrl}/sitemap.xml`,
        `${primarySiteUrl}/sitemap-international.xml`,
        `${primarySiteUrl}/sitemap-pl.xml`,
        `${enSiteUrl}/sitemap-en.xml`,
        `${germanSiteUrl}/sitemap-de.xml`,
    ]) {
        if (!seenSitemaps.has(entry)) {
            seenSitemaps.add(entry);
            sitemapUrls.push(entry);
        }
    }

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
                    '/api/sitemap/index',
                    '/api/sitemap/procedures',
                    '/api/sitemap/staff',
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
                    '/api/sitemap/index',
                    '/api/sitemap/procedures',
                    '/api/sitemap/staff',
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
                    '/api/sitemap/index',
                    '/api/sitemap/procedures',
                    '/api/sitemap/staff',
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
