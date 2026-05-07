import { describe, expect, it } from 'vitest';
import { newsUpdateDraftSchema, newsUpdateSchema, wantsStrictNewsUpdateValidation } from './news';

describe('news update validation', () => {
    it('uses strict path when is_published is omitted', () => {
        expect(wantsStrictNewsUpdateValidation({ title: 'x' })).toBe(true);
    });

    it('uses draft path when is_published is false', () => {
        expect(wantsStrictNewsUpdateValidation({ is_published: false })).toBe(false);
    });

    it('draft update accepts SEO title that does not include focus keyword', () => {
        const seoTitle60 = 'Plastyka powiek – kiedy spojrzenie mówi „jestem zmęczona”, c';
        const parsed = newsUpdateDraftSchema.safeParse({
            content: 'word '.repeat(700),
            is_published: false,
            seo: {
                seoTitle: seoTitle60,
                metaDescription: 'x'.repeat(120),
                focusKeyword: 'blefaroplastyka',
                ogTitle: 'Blefaroplastyka intro',
                ogDescription: 'blefaroplastyka ' + 'y'.repeat(180),
                ogImageUrl: 'https://example.com/x.png',
                schemaType: 'NewsArticle',
                twitterTitle: '',
                twitterDescription: '',
            },
        });
        expect(parsed.success).toBe(true);
    });

    it('strict update rejects when focus keyword is missing from SEO title', () => {
        const seoTitle60 = 'Plastyka powiek – kiedy spojrzenie mówi „jestem zmęczona”, c';
        const parsed = newsUpdateSchema.safeParse({
            content: 'word '.repeat(700),
            is_published: true,
            seo: {
                seoTitle: seoTitle60,
                metaDescription: 'blefaroplastyka ' + 'x'.repeat(105),
                focusKeyword: 'blefaroplastyka',
                ogTitle: 'Blefaroplastyka',
                ogDescription: 'blefaroplastyka ' + 'y'.repeat(180),
                ogImageUrl: 'https://example.com/x.png',
                schemaType: 'NewsArticle',
                twitterTitle: '',
                twitterDescription: '',
            },
        });
        expect(parsed.success).toBe(false);
    });

    it('strict update allows publication without seo metadata when core fields are present', () => {
        const parsed = newsUpdateSchema.safeParse({
            content: 'word '.repeat(700),
            is_published: true,
            image_url: 'https://example.com/x.png',
            image_alt: 'blefaroplastyka image alt text',
        });
        expect(parsed.success).toBe(true);
    });

    it('strict update still requires content for publication', () => {
        const parsed = newsUpdateSchema.safeParse({
            is_published: true,
            image_url: 'https://example.com/x.png',
            image_alt: 'blefaroplastyka image alt text',
        });
        expect(parsed.success).toBe(false);
        if (parsed.success) return;
        expect(parsed.error.issues.some((issue) => issue.path.join('.') === 'content')).toBe(true);
    });

    it('strict update still requires image_url for publication', () => {
        const parsed = newsUpdateSchema.safeParse({
            is_published: true,
            content: 'word '.repeat(700),
            image_alt: 'blefaroplastyka image alt text',
        });
        expect(parsed.success).toBe(false);
        if (parsed.success) return;
        expect(parsed.error.issues.some((issue) => issue.path.join('.') === 'image_url')).toBe(
            true
        );
    });

    it('strict update still requires image_alt for publication', () => {
        const parsed = newsUpdateSchema.safeParse({
            is_published: true,
            content: 'word '.repeat(700),
            image_url: 'https://example.com/x.png',
        });
        expect(parsed.success).toBe(false);
        if (parsed.success) return;
        expect(parsed.error.issues.some((issue) => issue.path.join('.') === 'image_alt')).toBe(
            true
        );
    });
});
