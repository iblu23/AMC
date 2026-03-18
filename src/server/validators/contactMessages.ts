import { z } from 'zod';

export const CONTACT_MESSAGE_STATUS = ['new', 'read', 'archived'] as const;

export type ContactMessageStatus = (typeof CONTACT_MESSAGE_STATUS)[number];

const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MAX_SUBJECT_LENGTH = 200;
const MAX_MESSAGE_LENGTH = 2000;

function stripControlCharacters(value: string): string {
    return Array.from(value)
        .filter((character) => {
            const code = character.charCodeAt(0);
            return (
                code === 0x09 || code === 0x0a || code === 0x0d || (code >= 0x20 && code !== 0x7f)
            );
        })
        .join('');
}

function sanitizeSingleLine(value: string): string {
    return stripControlCharacters(value)
        .normalize('NFKC')
        .replace(/[<>]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

export function sanitizeMultilineText(value: string): string {
    return stripControlCharacters(value)
        .normalize('NFKC')
        .replace(/[<>]/g, '')
        .replace(/\r\n/g, '\n')
        .split('\n')
        .map((line) => line.replace(/\s+/g, ' ').trim())
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

export const submitContactMessageSchema = z.object({
    name: z.string().transform(sanitizeSingleLine).pipe(z.string().min(2).max(MAX_NAME_LENGTH)),
    email: z
        .string()
        .transform((value) => sanitizeSingleLine(value).toLowerCase())
        .pipe(z.string().email().max(MAX_EMAIL_LENGTH)),
    subject: z
        .string()
        .transform(sanitizeSingleLine)
        .pipe(z.string().min(1).max(MAX_SUBJECT_LENGTH)),
    message: z
        .string()
        .transform(sanitizeMultilineText)
        .pipe(z.string().min(10).max(MAX_MESSAGE_LENGTH)),
    captchaToken: z.string().trim().min(1, 'Captcha token is required').max(2048),
});

export const listContactMessagesQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
    search: z.string().trim().max(200).optional(),
    status: z.enum(CONTACT_MESSAGE_STATUS).optional(),
    from: z
        .string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
    to: z
        .string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
    sortBy: z.enum(['createdAt', 'name', 'email', 'subject', 'status']).default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const updateContactMessageSchema = z.object({
    status: z.enum(CONTACT_MESSAGE_STATUS),
});

export type SubmitContactMessageInput = z.infer<typeof submitContactMessageSchema>;
export type ListContactMessagesQuery = z.infer<typeof listContactMessagesQuerySchema>;
export type UpdateContactMessageInput = z.infer<typeof updateContactMessageSchema>;
