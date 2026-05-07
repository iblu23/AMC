import { describe, expect, it } from 'vitest';
import {
    blocksToHtml,
    buildNewsSavePayload,
    createBlockId,
    createDefaultBlockContent,
    resolveEffectiveFeaturedImage,
    type Block,
} from './editorPersistence';

describe('editorPersistence', () => {
    it('preserves raw blocks when serializing HTML', () => {
        const blocks: Block[] = [
            {
                id: createBlockId(),
                type: 'raw',
                content: {
                    ...createDefaultBlockContent(),
                    html: '<blockquote><strong>Structured</strong> content</blockquote>',
                },
            },
        ];

        expect(blocksToHtml(blocks)).toContain(
            '<blockquote><strong>Structured</strong> content</blockquote>'
        );
    });

    it('prefers the explicit featured image over block fallback', () => {
        expect(
            resolveEffectiveFeaturedImage(
                'https://cdn.example.com/featured.jpg',
                'Lead image alt',
                {
                    imageUrl: 'https://cdn.example.com/body.jpg',
                    imageAlt: 'Body image alt',
                }
            )
        ).toEqual({
            imageUrl: 'https://cdn.example.com/featured.jpg',
            imageAlt: 'Lead image alt',
        });
    });

    it('builds the same payload shape for drafts and supports clearing a featured image', () => {
        const payload = buildNewsSavePayload({
            content: {
                title: 'Article title',
                slug: 'article-title',
                excerpt: '',
                imageUrl: '',
                imageAlt: '',
                authorId: 12,
                blocks: [
                    {
                        id: 'intro',
                        type: 'text',
                        content: {
                            ...createDefaultBlockContent(),
                            text: 'Paragraph with emoji 😀 and enough text for fallback excerpt.',
                        },
                    },
                ],
            },
            seoData: {
                seoTitle: 'SEO title',
                metaDescription: 'Custom description',
                focusKeyword: 'article',
                ogTitle: 'OG title',
                ogDescription: 'OG description',
                ogImageUrl: '',
                schemaType: 'NewsArticle',
                twitterTitle: 'Twitter title',
                twitterDescription: 'Twitter description',
            },
            publish: false,
            fallbackFeaturedImage: {
                imageUrl: null,
                imageAlt: null,
            },
        });

        expect(payload).toMatchObject({
            title: 'Article title',
            slug: 'article-title',
            image_url: null,
            image_alt: null,
            author_id: 12,
            is_published: false,
            seo: {
                metaDescription: 'Custom description',
                focusKeyword: 'article',
            },
        });
        expect(payload.excerpt).toContain('emoji 😀');
        expect(payload.content).toContain('emoji 😀');
    });
});
