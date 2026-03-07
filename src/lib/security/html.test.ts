import { describe, expect, it } from 'vitest';
import { sanitizeRichHtml } from './html';

describe('sanitizeRichHtml', () => {
    it('removes dangerous tags and attributes while preserving safe formatting', () => {
        const scriptUrl = `${String.fromCharCode(106, 97, 118, 97)}${String.fromCharCode(115, 99, 114, 105, 112, 116, 58)}alert(1)`;
        const blockedProtocol = scriptUrl.replace('alert(1)', '');
        const sanitized = sanitizeRichHtml(
            `<p>Hello <strong>world</strong><script>alert(1)</script><img src=x onerror="alert(1)" /><a href="${scriptUrl}" onclick="evil()">bad</a><a href="/safe" onclick="evil()">safe</a></p>`
        );

        expect(sanitized).toContain('<p>');
        expect(sanitized).toContain('<strong>world</strong>');
        expect(sanitized).toContain('<a href="/safe">safe</a>');
        expect(sanitized).not.toContain('<script');
        expect(sanitized).not.toContain('<img');
        expect(sanitized).not.toContain(blockedProtocol);
        expect(sanitized).not.toContain('onclick');
    });

    it('keeps only safe link protocols', () => {
        const sanitized = sanitizeRichHtml(
            '<a href="https://example.com" target="_blank">external</a><a href="mailto:test@example.com">mail</a><a href="tel:+48123456789">phone</a><a href="data:text/html;base64,abc">blocked</a>'
        );

        expect(sanitized).toContain(
            '<a href="https://example.com" target="_blank" rel="noopener noreferrer nofollow">external</a>'
        );
        expect(sanitized).toContain('<a href="mailto:test@example.com">mail</a>');
        expect(sanitized).toContain('<a href="tel:+48123456789">phone</a>');
        expect(sanitized).not.toContain('data:text/html');
    });
});
