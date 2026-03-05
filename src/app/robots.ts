import type { MetadataRoute } from 'next';
import { getSiteUrlForLocale } from '@/lib/seoConfig';

export default function robots(): MetadataRoute.Robots {
    const primarySiteUrl = getSiteUrlForLocale('pl');
    const germanSiteUrl = getSiteUrlForLocale('de');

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
                ],
                disallow: ['/admin', '/admin/*', '/api/*'],
            },
            {
                userAgent: ['Twitterbot', 'facebookexternalhit', 'LinkedInBot'],
                allow: '/',
            },
        ],
        sitemap: [
            `${primarySiteUrl}/sitemap.xml`,
            `${primarySiteUrl}/sitemap-international.xml`,
            `${primarySiteUrl}/sitemap-en.xml`,
            `${primarySiteUrl}/sitemap-pl.xml`,
            `${germanSiteUrl}/sitemap-de.xml`,
        ],
        host: primarySiteUrl,
    };
}
