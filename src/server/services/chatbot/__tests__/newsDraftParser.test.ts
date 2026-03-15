import { describe, expect, it } from 'vitest';
import { parseNewsDraft, createFallbackNewsDraft } from '../newsDraftParser';

describe('parseNewsDraft', () => {
    it('parses valid JSON with all fields', () => {
        const input =
            '{"title":"Test Title","excerpt":"Short excerpt","content":"Full content here."}';
        const result = parseNewsDraft(input);

        expect(result).toEqual({
            title: 'Test Title',
            excerpt: 'Short excerpt',
            content: 'Full content here.',
        });
    });

    it('parses JSON wrapped in markdown code fences', () => {
        const input = '```json\n{"title":"Title","excerpt":"Excerpt","content":"Content"}\n```';
        const result = parseNewsDraft(input);

        expect(result).toEqual({
            title: 'Title',
            excerpt: 'Excerpt',
            content: 'Content',
        });
    });

    it('extracts JSON from surrounding text', () => {
        const input =
            'Here is the result:\n{"title":"Extracted","excerpt":"Good","content":"Body text"}\nEnd of response.';
        const result = parseNewsDraft(input);

        expect(result).toEqual({
            title: 'Extracted',
            excerpt: 'Good',
            content: 'Body text',
        });
    });

    it('returns null when title is missing', () => {
        const input = '{"excerpt":"Only excerpt","content":"Only content"}';
        const result = parseNewsDraft(input);
        expect(result).toBeNull();
    });

    it('returns null when content is missing', () => {
        const input = '{"title":"Title only","excerpt":"Some excerpt"}';
        const result = parseNewsDraft(input);
        expect(result).toBeNull();
    });

    it('returns null for non-JSON input', () => {
        const result = parseNewsDraft('This is just plain text with no JSON at all');
        expect(result).toBeNull();
    });

    it('handles nested JSON with escaped quotes', () => {
        const input =
            '{"title":"Title with \\"quotes\\"","excerpt":"OK","content":"Body with \\"nested\\" text."}';
        const result = parseNewsDraft(input);

        expect(result).not.toBeNull();
        expect(result?.title).toContain('"quotes"');
    });
});

describe('createFallbackNewsDraft', () => {
    it('creates a draft from plain text content', () => {
        const result = createFallbackNewsDraft(
            'Some long article body text that is useful. It has multiple sentences for extraction.',
            'Test Topic'
        );

        expect(result).not.toBeNull();
        expect(result?.title).toBe('Test Topic');
        expect(result?.content).toBeTruthy();
    });

    it('uses default title when topic is empty', () => {
        const result = createFallbackNewsDraft('Article content here that is long enough.', '');

        expect(result).not.toBeNull();
        expect(result?.title).toBe('Nowoczesna chirurgia plastyczna w 2026');
    });

    it('extracts title from partial JSON', () => {
        const input =
            '{"title":"My Title","excerpt":"Brief","content":"Full body text of article."}';
        const result = createFallbackNewsDraft(input, 'Fallback Topic');

        expect(result).not.toBeNull();
        expect(result?.title).toBe('My Title');
    });

    it('returns null for empty content', () => {
        const result = createFallbackNewsDraft('', 'Some Topic');
        expect(result).toBeNull();
    });

    it('limits excerpt to 260 characters', () => {
        const longContent = 'A'.repeat(500);
        const result = createFallbackNewsDraft(longContent, 'Title');

        expect(result).not.toBeNull();
        expect(result!.excerpt.length).toBeLessThanOrEqual(260);
    });
});
