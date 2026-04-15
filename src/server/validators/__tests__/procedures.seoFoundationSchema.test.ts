import { describe, expect, it } from 'vitest';
import { procedureCreateSchema } from '@/server/validators/procedures';

describe('procedureCreateSchema SEO foundation constraints', () => {
    it('rejects invalid slug format', () => {
        expect(() =>
            procedureCreateSchema.parse({
                name: 'Test Procedure',
                slug: 'Invalid Slug With Spaces',
            })
        ).toThrowError();
    });

    it('accepts structured sections payload', () => {
        const parsed = procedureCreateSchema.parse({
            name: 'Structured Procedure',
            slug: 'structured-procedure',
            h1: 'Structured Procedure H1',
            treatment: {
                locale: 'pl',
                structured_sections: [
                    {
                        id: 's-1',
                        key: 'about_procedure',
                        type: 'about',
                        title: 'About',
                        body: 'Detailed about section',
                        bullets: ['Bullet 1'],
                        cta: 'Book consultation',
                        media: [],
                        order: 0,
                        isCollapsed: false,
                    },
                ],
                rich_content_blocks: [
                    {
                        id: 'b-1',
                        type: 'faq',
                        title: 'FAQ',
                        content: 'Question and answer',
                    },
                ],
            },
        });

        expect(parsed.h1).toBe('Structured Procedure H1');
        expect(parsed.treatment?.structured_sections?.[0]?.type).toBe('about');
        expect(parsed.treatment?.rich_content_blocks?.[0]?.type).toBe('faq');
    });
});
