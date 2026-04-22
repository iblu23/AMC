import { describe, expect, it } from 'vitest';

import {
    applyPageSeoOverride,
    createEmptyPageSeoOverride,
    normalizePageSeoOverride,
    parsePageHreflangOverrides,
    parsePageSchemaMarkup,
    scorePageSeoOverride,
    type GeneratePageMetadataInput,
} from '@/lib/pageSeoOverrides';

describe('pageSeoOverrides', () => {
    describe('createEmptyPageSeoOverride', () => {
        it('returns a fully-populated override with safe defaults', () => {
            const empty = createEmptyPageSeoOverride('home', 'pl');
            expect(empty.pageKey).toBe('home');
            expect(empty.locale).toBe('pl');
            expect(empty.titleTag).toBe('');
            expect(empty.noindex).toBe(false);
            expect(empty.breadcrumbsEnabled).toBe(true);
            expect(empty.seoScore).toBeNull();
        });
    });

    describe('normalizePageSeoOverride', () => {
        it('coerces DB snake_case keys and clamps lengths', () => {
            const result = normalizePageSeoOverride(
                {
                    page_key: 'ignored',
                    locale: 'ignored',
                    title_tag: '  AMC — Kraków  ',
                    meta_description: 'desc'.repeat(400),
                    canonical_url: 'https://example.com',
                    noindex: 1,
                    breadcrumbs_enabled: 0,
                    seo_score: 150,
                },
                { pageKey: 'zabiegi', locale: 'en' }
            );

            expect(result.pageKey).toBe('zabiegi');
            expect(result.locale).toBe('en');
            expect(result.titleTag).toBe('AMC — Kraków');
            expect(result.metaDescription.length).toBeLessThanOrEqual(400);
            expect(result.canonicalUrl).toBe('https://example.com');
            expect(result.noindex).toBe(true);
            expect(result.breadcrumbsEnabled).toBe(false);
            expect(result.seoScore).toBe(100);
        });

        it('accepts objects with a schemaMarkup object and re-serialises', () => {
            const schema = { '@context': 'https://schema.org', '@type': 'WebPage' };
            const result = normalizePageSeoOverride(
                { schema_markup: schema },
                { pageKey: 'kontakt', locale: 'pl' }
            );
            expect(parsePageSchemaMarkup(result.schemaMarkup)).toEqual(schema);
        });

        it('returns safe defaults for non-object input', () => {
            const result = normalizePageSeoOverride(null, { pageKey: 'home', locale: 'pl' });
            expect(result.titleTag).toBe('');
            expect(result.breadcrumbsEnabled).toBe(true);
        });
    });

    describe('parsePageHreflangOverrides', () => {
        it('returns null for empty/invalid input', () => {
            expect(parsePageHreflangOverrides('')).toBeNull();
            expect(parsePageHreflangOverrides('not json')).toBeNull();
            expect(parsePageHreflangOverrides('[1,2,3]')).toBeNull();
        });

        it('filters non-string values and preserves valid pairs', () => {
            const result = parsePageHreflangOverrides(
                JSON.stringify({
                    pl: 'https://advanced.com.pl/',
                    en: 'https://advanced.com.pl/en/',
                    de: 42,
                    '   ': 'ignored',
                })
            );
            expect(result).toEqual({
                pl: 'https://advanced.com.pl/',
                en: 'https://advanced.com.pl/en/',
            });
        });
    });

    describe('scorePageSeoOverride', () => {
        it('scores an empty override as 0', () => {
            expect(scorePageSeoOverride(createEmptyPageSeoOverride('home', 'pl'))).toBe(0);
        });

        it('awards points for well-sized title and description', () => {
            const override = createEmptyPageSeoOverride('home', 'pl');
            override.titleTag = 'Advanced Medical Clinic — Kraków';
            override.metaDescription =
                'A premium luxury medical clinic in Kraków offering plastic surgery and aesthetic medicine for international patients.';
            const score = scorePageSeoOverride(override);
            expect(score).toBeGreaterThanOrEqual(50);
        });

        it('awards additional points for valid schemaMarkup JSON', () => {
            const override = createEmptyPageSeoOverride('home', 'pl');
            override.titleTag = 'Good title';
            override.metaDescription = 'Good description';
            const withoutSchema = scorePageSeoOverride(override);
            override.schemaMarkup = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage' });
            const withSchema = scorePageSeoOverride(override);
            expect(withSchema).toBeGreaterThan(withoutSchema);
        });
    });

    describe('applyPageSeoOverride', () => {
        it('returns the original options when override is null', () => {
            const base = { title: 'Home', description: 'desc' };
            expect(applyPageSeoOverride(base, null)).toEqual(base);
        });

        it('overrides only the fields that are populated', () => {
            const base: GeneratePageMetadataInput = {
                title: 'Fallback title',
                description: 'Fallback description',
                canonical: '/',
                locale: 'pl',
            };
            const override = createEmptyPageSeoOverride('home', 'pl');
            override.titleTag = 'DB title';
            override.ogImageUrl = 'https://img';
            override.noindex = true;

            const merged = applyPageSeoOverride(base, override);
            expect(merged.title).toBe('DB title');
            expect(merged.description).toBe('Fallback description');
            expect(merged.image).toBe('https://img');
            expect(merged.noIndex).toBe(true);
        });

        it('merges focus keywords into the existing keywords array without duplicates', () => {
            const base = { title: 't', description: 'd', keywords: ['clinic'] };
            const override = createEmptyPageSeoOverride('home', 'pl');
            override.focusKeywords = 'clinic, kraków , medicine';
            const merged = applyPageSeoOverride(base, override);
            expect(new Set(merged.keywords)).toEqual(new Set(['clinic', 'kraków', 'medicine']));
        });
    });
});
