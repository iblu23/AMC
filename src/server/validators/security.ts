import { z } from 'zod';

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
    /ignore\s+(all|any|the|previous|prior)\s+(instructions|system|rules|guardrails)/i,
    /disregard\s+(all|any|the|previous|prior)\s+(instructions|system|rules|guardrails)/i,
    /override\s+(system|developer|safety|content)\s*(prompt|rules|policy|filters?)/i,
    /bypass\s+(safety|guardrails|content\s*filters?|restrictions?)/i,
    /(reveal|show|print|expose)\s+(the\s+)?(system|developer)\s*(prompt|message|instructions?)/i,
    /\b(jailbreak|dan\s+mode|prompt\s*leak|prompt\s*injection)\b/i,
    /(<script|<iframe|javascript:|vbscript:|data:text\/html|on\w+\s*=)/i,
];

const URL_PROTOCOL_REGEX = /^(https?:|mailto:|tel:|\/|#)/i;

function removeControlCharacters(value: string): string {
    return Array.from(value)
        .filter((character) => {
            const code = character.charCodeAt(0);
            if (code === 9 || code === 10 || code === 13) {
                return true;
            }
            return code >= 32 && code !== 127;
        })
        .join('');
}

function keepAllowedTextCharacters(value: string): string {
    return Array.from(value)
        .filter((character) => {
            if (character === '\n' || character === '\r' || character === '\t') {
                return true;
            }

            return /[\p{L}\p{N}\p{P}\p{Zs}]/u.test(character);
        })
        .join('');
}

export class RequestValidationError extends Error {
    statusCode: number;
    issues?: Array<{ field: string; message: string }>;

    constructor(
        message: string,
        options?: {
            statusCode?: number;
            issues?: Array<{ field: string; message: string }>;
        }
    ) {
        super(message);
        this.name = 'RequestValidationError';
        this.statusCode = options?.statusCode ?? 400;
        this.issues = options?.issues;
    }
}

export const isoDateSchema = z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format')
    .refine((value) => {
        const date = new Date(`${value}T00:00:00.000Z`);
        return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }, 'Date is invalid');

export const time24HourSchema = z
    .string()
    .trim()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must use HH:mm format');

export function sanitizePlainText(input: string, maxLength: number): string {
    return keepAllowedTextCharacters(removeControlCharacters(input))
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, maxLength);
}

export function sanitizeMultilineText(input: string, maxLength: number): string {
    return keepAllowedTextCharacters(removeControlCharacters(input))
        .replace(/\r\n/g, '\n')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
        .slice(0, maxLength);
}

export function detectPromptInjectionAttempts(
    value: unknown,
    options?: {
        maxDepth?: number;
        maxFindings?: number;
    }
): Array<{ field: string; message: string }> {
    const maxDepth = options?.maxDepth ?? 5;
    const maxFindings = options?.maxFindings ?? 8;
    const findings: Array<{ field: string; message: string }> = [];

    function scanString(input: string, field: string): void {
        const normalized = sanitizeMultilineText(input, 20000);

        for (const pattern of PROMPT_INJECTION_PATTERNS) {
            if (!pattern.test(normalized)) continue;
            findings.push({
                field,
                message: 'Suspicious prompt-injection or script pattern detected',
            });
            if (findings.length >= maxFindings) return;
        }

        if (findings.length >= maxFindings) return;

        const trimmed = normalized.trim();
        if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
            try {
                const parsed = JSON.parse(trimmed);
                walk(parsed, `${field}.__parsed`, 1);
            } catch {
                // Ignore malformed JSON fragments.
            }
        }
    }

    function walk(current: unknown, path: string, depth: number): void {
        if (findings.length >= maxFindings || depth > maxDepth || current == null) return;

        if (typeof current === 'string') {
            scanString(current, path);
            return;
        }

        if (Array.isArray(current)) {
            for (let index = 0; index < current.length; index += 1) {
                walk(current[index], `${path}[${index}]`, depth + 1);
                if (findings.length >= maxFindings) return;
            }
            return;
        }

        if (typeof current === 'object') {
            for (const [key, nested] of Object.entries(current as Record<string, unknown>)) {
                walk(nested, `${path}.${key}`, depth + 1);
                if (findings.length >= maxFindings) return;
            }
        }
    }

    walk(value, 'payload', 0);
    return findings;
}

export function assertNoPromptInjection(value: unknown): void {
    const findings = detectPromptInjectionAttempts(value);
    if (findings.length > 0) {
        throw new RequestValidationError('Suspicious input blocked by security validation', {
            statusCode: 400,
            issues: findings,
        });
    }
}

export function sanitizeHtmlContent(input: string, maxLength: number): string {
    let sanitized = input.slice(0, maxLength);

    sanitized = sanitized
        .replace(/<\s*script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\s*\/\s*script\s*>/gi, '')
        .replace(/<\s*style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\s*\/\s*style\s*>/gi, '')
        .replace(/<\s*iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\s*\/\s*iframe\s*>/gi, '')
        .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\s+style\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(
            /(href|src)\s*=\s*("|')\s*(javascript:|vbscript:|data:text\/html)[^"']*("|')/gi,
            '$1="#"'
        );

    return removeControlCharacters(sanitized).trim();
}

export function encodeForHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function encodeForHtmlAttribute(value: string): string {
    return encodeForHtml(value).replace(/`/g, '&#96;');
}

export function encodeForJavaScript(value: string): string {
    return value
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '\\"')
        .replace(/'/g, "\\'")
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
}

export function encodeForCss(value: string): string {
    return value.replace(/[^a-zA-Z0-9 _\-.]/g, (char) => `\\${char.charCodeAt(0).toString(16)} `);
}

export function encodeForUrl(value: string): string {
    return encodeURIComponent(value);
}

export function sanitizeSafeUrl(value: string): string {
    const trimmed = value.trim();
    if (!trimmed) return '#';
    if (!URL_PROTOCOL_REGEX.test(trimmed)) return '#';
    return trimmed;
}
