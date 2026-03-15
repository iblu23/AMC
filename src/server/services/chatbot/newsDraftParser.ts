/**
 * Chatbot service – news draft JSON extraction and repair.
 *
 * Handles the brittle process of parsing LLM output that should be JSON
 * but may contain markdown fences, extra keys, or malformed structure.
 * Includes a self-repair pass via the same model when initial parsing fails.
 */

import { log } from '@/lib/logger';
import type { ChatbotConfig, ChatbotProvider, NewsDraft } from './types';
import { callHuggingFaceChat, getHuggingFaceKeys } from './providerClient';

/* ------------------------------------------------------------------ */
/*  Balanced JSON extraction                                          */
/* ------------------------------------------------------------------ */

function extractBalancedJsonSegment(input: string, startIndex: number): string | null {
    const opening = input[startIndex];
    const closing = opening === '{' ? '}' : opening === '[' ? ']' : '';
    if (!closing) return null;

    let depth = 0;
    let inString = false;
    let isEscaped = false;

    for (let index = startIndex; index < input.length; index += 1) {
        const char = input[index];

        if (inString) {
            if (isEscaped) {
                isEscaped = false;
                continue;
            }
            if (char === '\\') {
                isEscaped = true;
                continue;
            }
            if (char === '"') {
                inString = false;
            }
            continue;
        }

        if (char === '"') {
            inString = true;
            continue;
        }

        if (char === opening) {
            depth += 1;
        } else if (char === closing) {
            depth -= 1;
            if (depth === 0) {
                return input.slice(startIndex, index + 1);
            }
        }
    }

    return null;
}

function extractJsonObject(input: string): unknown {
    const cleaned = input
        .replace(/```(?:json)?\s*/gi, '')
        .replace(/```/g, '')
        .trim();

    try {
        return JSON.parse(cleaned);
    } catch {
        // continue to bounded extraction
    }

    for (let index = 0; index < cleaned.length; index += 1) {
        if (cleaned[index] !== '{' && cleaned[index] !== '[') continue;
        const segment = extractBalancedJsonSegment(cleaned, index);
        if (!segment) continue;
        try {
            return JSON.parse(segment);
        } catch {
            // try next segment
        }
    }

    throw new Error('Invalid JSON response for news draft');
}

/* ------------------------------------------------------------------ */
/*  Field-level regex extraction (last resort)                        */
/* ------------------------------------------------------------------ */

function stripCodeFences(input: string): string {
    return input
        .replace(/```(?:json)?\s*/gi, '')
        .replace(/```/g, '')
        .trim();
}

function extractJsonStringField(input: string, fieldName: 'title' | 'excerpt' | 'content'): string {
    const regex = new RegExp(`"${fieldName}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`, 'i');
    const match = input.match(regex);
    if (!match?.[1]) return '';
    try {
        return JSON.parse(`"${match[1]}"`).trim();
    } catch {
        return match[1].trim();
    }
}

/* ------------------------------------------------------------------ */
/*  Parse helpers                                                     */
/* ------------------------------------------------------------------ */

export function parseNewsDraft(reply: string): NewsDraft | null {
    try {
        const parsed = extractJsonObject(reply) as Partial<NewsDraft>;
        const title = String(parsed?.title ?? '').trim();
        const excerpt = String(parsed?.excerpt ?? '').trim();
        const content = String(parsed?.content ?? '').trim();

        if (!title || !content) return null;
        return { title, excerpt, content };
    } catch {
        return null;
    }
}

export function createFallbackNewsDraft(rawReply: string, topic: string): NewsDraft | null {
    const cleaned = stripCodeFences(rawReply);
    const titleFromReply = extractJsonStringField(cleaned, 'title');
    const excerptFromReply = extractJsonStringField(cleaned, 'excerpt');
    const contentFromReply = extractJsonStringField(cleaned, 'content');

    const plainContent = (contentFromReply || cleaned)
        .replace(/^\s*\{[\s\S]*$/g, '')
        .replace(/^\s*"?title"?\s*:\s*/i, '')
        .trim();

    const content = plainContent.length > 0 ? plainContent : cleaned;
    const title = (titleFromReply || topic || 'Nowoczesna chirurgia plastyczna w 2026').trim();

    if (!content.trim()) {
        return null;
    }

    const firstSentence = content
        .replace(/\s+/g, ' ')
        .split(/(?<=[.!?])\s+/)
        .find((sentence) => sentence.trim().length > 20);

    return {
        title,
        excerpt: (excerptFromReply || firstSentence || content.slice(0, 220)).trim().slice(0, 260),
        content: content.trim(),
    };
}

/* ------------------------------------------------------------------ */
/*  Model-based repair                                                */
/* ------------------------------------------------------------------ */

export async function repairNewsDraftWithModel(input: {
    provider: ChatbotProvider;
    model: string;
    config: ChatbotConfig;
    malformedReply: string;
}): Promise<string | null> {
    const malformedReply = input.malformedReply.slice(0, 12000);
    const repairPrompt = `Napraw format odpowiedzi do poprawnego JSON.
Zwróć WYŁĄCZNIE poprawny JSON w schemacie:
{"title":"...","excerpt":"...","content":"..."}
Bez markdown, bez dodatkowych kluczy, bez komentarzy.

Tekst do naprawy:
${malformedReply}`;

    try {
        if (input.provider !== 'huggingface') return null;

        const keys = getHuggingFaceKeys(input.config);
        if (keys.length === 0) return null;

        return await callHuggingFaceChat(
            keys[0],
            input.model,
            [
                {
                    role: 'system',
                    content:
                        'You repair malformed outputs into strict JSON with keys: title, excerpt, content.',
                },
                { role: 'user', content: repairPrompt },
            ],
            0.1,
            2048
        );
    } catch (repairError) {
        log.warn('News draft repair pass failed', {
            route: '/api/chatbot/message',
            provider: input.provider,
            error: repairError instanceof Error ? repairError.message : 'unknown error',
        });
    }

    return null;
}
