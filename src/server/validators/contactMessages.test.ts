import { describe, expect, it } from 'vitest';
import {
    listContactMessagesQuerySchema,
    sanitizeMultilineText,
    submitContactMessageSchema,
} from './contactMessages';

describe('contactMessages validator', () => {
    it('sanitizes and normalizes valid contact submissions', () => {
        const parsed = submitContactMessageSchema.parse({
            name: '  <Jan   Kowalski>  ',
            email: ' JAN.KOWALSKI@EXAMPLE.COM  ',
            subject: '  <Pytanie   o   wizytę> ',
            message: '  <Dzień dobry>\n\nCzy mogę umówić konsultację?  ',
            captchaToken: 'captcha-token',
        });

        expect(parsed).toEqual({
            name: 'Jan Kowalski',
            email: 'jan.kowalski@example.com',
            subject: 'Pytanie o wizytę',
            message: 'Dzień dobry\n\nCzy mogę umówić konsultację?',
            captchaToken: 'captcha-token',
        });
    });

    it('rejects invalid email addresses', () => {
        expect(() =>
            submitContactMessageSchema.parse({
                name: 'Jan Kowalski',
                email: 'not-an-email',
                subject: 'Temat',
                message: 'Wiadomość testowa, która ma wystarczającą długość.',
                captchaToken: 'test-token',
            })
        ).toThrow();
    });

    it('rejects missing captchaToken', () => {
        expect(() =>
            submitContactMessageSchema.parse({
                name: 'Jan Kowalski',
                email: 'jan@example.com',
                subject: 'Temat',
                message: 'Wiadomość testowa, która ma wystarczającą długość.',
            })
        ).toThrow();
    });

    it('rejects empty captchaToken', () => {
        expect(() =>
            submitContactMessageSchema.parse({
                name: 'Jan Kowalski',
                email: 'jan@example.com',
                subject: 'Temat',
                message: 'Wiadomość testowa, która ma wystarczającą długość.',
                captchaToken: '   ',
            })
        ).toThrow();
    });

    it('sanitizes multiline text and removes unsafe characters', () => {
        expect(sanitizeMultilineText(' <test>\u0000Line   one\n\n\nLine   two ')).toBe(
            'testLine one\n\nLine two'
        );
    });

    it('parses list filters with valid ISO dates', () => {
        const parsed = listContactMessagesQuerySchema.parse({
            page: '2',
            limit: '20',
            from: '2026-03-01',
            to: '2026-03-08',
            sortBy: 'name',
            sortOrder: 'asc',
        });

        expect(parsed).toMatchObject({
            page: 2,
            limit: 20,
            from: '2026-03-01',
            to: '2026-03-08',
            sortBy: 'name',
            sortOrder: 'asc',
        });
    });
});
