import { describe, expect, it } from 'vitest';
import {
    blocksToHtml,
    buildNewsSavePayload,
    createBlockId,
    createDefaultBlockContent,
    htmlToBlocks,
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

    it('reopens saved paragraph descriptions with inline markup as editable text', () => {
        const blocks = htmlToBlocks(
            '<p><strong>Original description</strong> text with <em>inline emphasis</em>.</p>',
            document
        );

        expect(blocks).toHaveLength(1);
        expect(blocks[0]).toMatchObject({
            type: 'text',
            content: {
                text: 'Original description text with inline emphasis.',
            },
        });
    });

    it('keeps layout-heavy unsupported HTML as raw blocks', () => {
        const blocks = htmlToBlocks(
            '<p>Intro <iframe src="https://example.com/embed"></iframe></p>',
            document
        );

        expect(blocks).toHaveLength(1);
        expect(blocks[0]).toMatchObject({
            type: 'raw',
        });
        expect(blocks[0]?.content.html).toContain('<iframe');
    });

    it('preserves <br/> line breaks inside a paragraph as visible spacing', () => {
        const blocks = htmlToBlocks(
            '<p>First line<br/>second line<br/>third line</p>',
            document
        );

        expect(blocks).toHaveLength(1);
        expect(blocks[0]).toMatchObject({ type: 'text' });
        expect(blocks[0]?.content.text).toBe('First line\nsecond line\nthird line');
    });

    it('renders consecutive paragraphs as separate text blocks with their own spacing', () => {
        const blocks = htmlToBlocks(
            '<p>Intro paragraph.</p><p>Second paragraph with <strong>bold</strong> text.</p>',
            document
        );

        expect(blocks).toHaveLength(2);
        expect(blocks[0]).toMatchObject({
            type: 'text',
            content: { text: 'Intro paragraph.' },
        });
        expect(blocks[1]).toMatchObject({
            type: 'text',
            content: { text: 'Second paragraph with bold text.' },
        });
    });

    it('round-trips a saved text block with newlines back to the same text', () => {
        const original = 'Line one\nLine two\nLine three';
        const block: Block = {
            id: createBlockId(),
            type: 'text',
            content: {
                ...createDefaultBlockContent(),
                text: original,
            },
        };

        const html = blocksToHtml([block]);
        expect(html).toContain('<br/>');

        const reopened = htmlToBlocks(html, document);
        expect(reopened).toHaveLength(1);
        expect(reopened[0]?.content.text).toBe(original);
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
