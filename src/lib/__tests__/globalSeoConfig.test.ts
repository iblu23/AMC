import { describe, expect, it } from 'vitest';

import {
    LASTMOD_STRATEGIES,
    SITEMAP_SEGMENTS,
    createDefaultRobotsTxtConfig,
    createDefaultSitemapConfig,
    createEmptyGlobalSeoConfig,
    normalizeGlobalSeoConfig,
    normalizeRobotsTxtConfig,
    normalizeSitemapConfig,
    parseGlobalSchemaJsonLd,
    renderRobotsTxt,
} from '@/lib/globalSeoConfig';

describe('globalSeoConfig', () => {
    describe('normalizeGlobalSeoConfig', () => {
        it('returns defaults for non-object input', () => {
            const empty = createEmptyGlobalSeoConfig();
            expect(normalizeGlobalSeoConfig(null)).toEqual(empty);
            expect(normalizeGlobalSeoConfig('nope' as unknown)).toEqual(empty);
        });

        it('clamps and preserves only valid string fields', () => {
            const result = normalizeGlobalSeoConfig({
                titleTemplate: '  %s | AMC  ',
                defaultOgImageUrl: 'https://img/og.jpg',
                twitterSite: '@amc',
                defaultBreadcrumbsEnabled: 'false',
                defaultTwitterCard: 'summary',
            });

            expect(result.titleTemplate).toBe('%s | AMC');
            expect(result.defaultOgImageUrl).toBe('https://img/og.jpg');
            expect(result.twitterSite).toBe('@amc');
            expect(result.defaultBreadcrumbsEnabled).toBe(false);
            expect(result.defaultTwitterCard).toBe('summary');
        });
    });

    describe('parseGlobalSchemaJsonLd', () => {
        it('returns null for invalid or empty JSON', () => {
            expect(parseGlobalSchemaJsonLd('')).toBeNull();
            expect(parseGlobalSchemaJsonLd('{not json')).toBeNull();
        });

        it('parses valid JSON object', () => {
            const parsed = parseGlobalSchemaJsonLd('{"@type":"MedicalClinic"}');
            expect(parsed).toEqual({ '@type': 'MedicalClinic' });
        });
    });

    describe('normalizeRobotsTxtConfig', () => {
        it('falls back to the default when input is invalid', () => {
            const result = normalizeRobotsTxtConfig(null);
            expect(result.rules.length).toBeGreaterThan(0);
            expect(result.sitemaps).toEqual([]);
        });

        it('filters invalid rules and clamps crawlDelay', () => {
            const result = normalizeRobotsTxtConfig({
                rules: [
                    { userAgent: 'Googlebot', allow: ['/'], disallow: ['/admin/'], crawlDelay: 100_000 },
                    null,
                    { userAgent: '', allow: [], disallow: [] },
                ],
                sitemaps: ['https://example.com/sitemap.xml', ''],
                host: 'example.com',
            });

            expect(result.rules.length).toBe(2);
            expect(result.rules[0]?.userAgent).toBe('Googlebot');
            expect(result.rules[0]?.crawlDelay).toBe(86_400);
            expect(result.sitemaps).toEqual(['https://example.com/sitemap.xml']);
        });
    });

    describe('renderRobotsTxt', () => {
        it('renders a well-formed robots.txt string from the config', () => {
            const cfg = createDefaultRobotsTxtConfig();
            cfg.sitemaps = ['https://advanced.com.pl/sitemap.xml'];
            cfg.host = 'advanced.com.pl';
            const output = renderRobotsTxt(cfg);
            expect(output).toContain('User-agent: *');
            expect(output).toContain('Disallow: /admin/');
            expect(output).toContain('Sitemap: https://advanced.com.pl/sitemap.xml');
            expect(output).toContain('Host: advanced.com.pl');
        });
    });

    describe('normalizeSitemapConfig', () => {
        it('falls back to defaults and filters unknown segments', () => {
            const result = normalizeSitemapConfig({
                enabledSegments: ['news', 'nope', 'procedures'],
                lastmodStrategy: 'weird',
                priorityOverrides: { home: 2, kontakt: 0.8, junk: 'no' },
            });

            expect(result.enabledSegments.every((s) => SITEMAP_SEGMENTS.includes(s))).toBe(true);
            expect(result.enabledSegments).toContain('news');
            expect(result.enabledSegments).toContain('procedures');
            expect(LASTMOD_STRATEGIES).toContain(result.lastmodStrategy);
            expect(result.priorityOverrides.home).toBe(1);
            expect(result.priorityOverrides.kontakt).toBe(0.8);
            expect(result.priorityOverrides.junk).toBeUndefined();
        });

        it('returns the default sitemap config for invalid input', () => {
            const result = normalizeSitemapConfig(null);
            expect(result).toEqual(createDefaultSitemapConfig());
        });
    });
});
