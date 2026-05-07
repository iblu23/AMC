import 'server-only';

import {
    callProviderWithKeyRotation,
    collectHuggingFaceApiKeys,
    resolveHuggingFaceModel,
} from '@/ai/huggingface';
import { log } from '@/lib/logger';

const GEMINI_MODEL = 'gemini-2.0-flash';
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const DEEPSEEK_ENDPOINT = 'https://api.deepseek.com/v1/chat/completions';
const TIMEOUT_MS = 30_000;
const MAX_TOKENS = 512;

// ─── DeepSeek raw REST call ──────────────────────────────────────────────────

async function callDeepSeek(prompt: string): Promise<string> {
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) throw new Error('DEEPSEEK_API_KEY not configured');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
        const res = await fetch(DEEPSEEK_ENDPOINT, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model: 'deepseek-chat',
                temperature: 0.2,
                max_tokens: MAX_TOKENS,
                messages: [{ role: 'user', content: prompt }],
            }),
            signal: controller.signal,
        });

        if (!res.ok) {
            const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
            throw new Error(`DeepSeek ${res.status}: ${body.error?.message ?? res.statusText}`);
        }

        const data = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
        };
        return data.choices?.[0]?.message?.content?.trim() ?? '';
    } finally {
        clearTimeout(timer);
    }
}

// ─── Gemini raw REST call ─────────────────────────────────────────────────────

async function callGemini(prompt: string): Promise<string> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY not configured');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
        const res = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                generationConfig: {
                    maxOutputTokens: MAX_TOKENS,
                    temperature: 0.2,
                },
            }),
            signal: controller.signal,
        });

        if (!res.ok) {
            const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
            throw new Error(`Gemini ${res.status}: ${body.error?.message ?? res.statusText}`);
        }

        const data = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
    } finally {
        clearTimeout(timer);
    }
}

// ─── HF fallback ─────────────────────────────────────────────────────────────

async function callHf(prompt: string): Promise<string> {
    const apiKeys = collectHuggingFaceApiKeys();
    if (apiKeys.length === 0) throw new Error('No HuggingFace API keys configured');

    return callProviderWithKeyRotation({
        apiKeys,
        model: resolveHuggingFaceModel(undefined),
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        maxTokens: MAX_TOKENS,
        route: '/lib/contentSeoAi.server',
    });
}

// ─── Provider with fallback ───────────────────────────────────────────────────

async function callAi(prompt: string): Promise<string> {
    if (process.env.DEEPSEEK_API_KEY) {
        try {
            return await callDeepSeek(prompt);
        } catch (err) {
            log.warn('DeepSeek failed for content SEO AI, falling back to Gemini/HF', { error: err });
        }
    }
    if (process.env.GEMINI_API_KEY) {
        try {
            return await callGemini(prompt);
        } catch (err) {
            log.warn('Gemini failed for content SEO AI, falling back to HF', { error: err });
        }
    }
    return callHf(prompt);
}

// ─── Public API ───────────────────────────────────────────────────────────────

export interface AltTextSuggestion {
    altText: string;
    provider: 'deepseek' | 'gemini' | 'hf';
}

export async function generateAltText(
    imageUrl: string,
    context: string
): Promise<AltTextSuggestion> {
    const prompt = [
        'You are an SEO specialist for a luxury medical aesthetics clinic (AMC, Poland).',
        'Generate a concise, descriptive image alt text (max 125 chars) for the following image.',
        `Image URL: ${imageUrl}`,
        context ? `Context: ${context}` : '',
        'Reply with only the alt text — no quotes, no explanation.',
    ]
        .filter(Boolean)
        .join('\n');

    const provider = process.env.DEEPSEEK_API_KEY ? 'deepseek' : process.env.GEMINI_API_KEY ? 'gemini' : 'hf';
    const altText = await callAi(prompt);
    return { altText: altText.slice(0, 125).trim(), provider };
}

export interface LinkSuggestion {
    anchor: string;
    targetPath: string;
    targetLabel: string;
    reason: string;
}

export interface LinkSuggestionsResult {
    suggestions: LinkSuggestion[];
    provider: 'deepseek' | 'gemini' | 'hf';
}

export async function suggestInternalLinks(
    contentExcerpt: string,
    pageIndex: { path: string; label: string; keywords: string }[]
): Promise<LinkSuggestionsResult> {
    const indexStr = pageIndex
        .slice(0, 30)
        .map((p) => `${p.path} — "${p.label}" — keywords: ${p.keywords}`)
        .join('\n');

    const prompt = [
        'You are an internal linking specialist for a luxury medical aesthetics clinic (AMC, Poland).',
        'Given the content excerpt below and a list of site pages (path, label, keywords),',
        'suggest up to 5 internal links that could be added to the content.',
        '',
        'Content excerpt (max 600 chars):',
        contentExcerpt.slice(0, 600),
        '',
        'Available pages:',
        indexStr,
        '',
        'Return a JSON array of objects with keys: anchor, targetPath, targetLabel, reason.',
        'Only return valid JSON — no markdown, no explanation.',
    ].join('\n');

    const provider = process.env.DEEPSEEK_API_KEY ? 'deepseek' : process.env.GEMINI_API_KEY ? 'gemini' : 'hf';
    const raw = await callAi(prompt);

    let suggestions: LinkSuggestion[] = [];
    try {
        const parsed = JSON.parse(raw.replace(/```json|```/gi, '').trim());
        if (Array.isArray(parsed)) {
            suggestions = parsed.slice(0, 5).map((item) => ({
                anchor: String(item.anchor ?? ''),
                targetPath: String(item.targetPath ?? ''),
                targetLabel: String(item.targetLabel ?? ''),
                reason: String(item.reason ?? ''),
            }));
        }
    } catch {
        log.warn('Failed to parse AI link suggestions JSON', { raw: raw.slice(0, 200) });
    }

    return { suggestions, provider };
}
