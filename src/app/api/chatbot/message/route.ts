import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { methodNotAllowed } from '../../_lib/methodNotAllowed';
import { checkRateLimit, getClientIp } from '@/server/utils/rateLimit';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

class ProviderApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
        super(message);
        this.name = 'ProviderApiError';
        this.status = status;
    }
}

type ChatbotProvider = 'openai' | 'gemini' | 'huggingface';

type NewsDraft = {
    title: string;
    excerpt: string;
    content: string;
};

const DEFAULT_MODEL_BY_PROVIDER: Record<ChatbotProvider, string> = {
    openai: 'gpt-4o-mini',
    gemini: 'gemini-2.5-flash',
    huggingface: 'mistralai/Mistral-7B-Instruct-v0.3',
};

function normalizeProvider(value: unknown): ChatbotProvider {
    if (value === 'openai' || value === 'gemini' || value === 'huggingface') return value;
    return 'openai';
}

function resolveModelForProvider(provider: ChatbotProvider, rawModel: unknown): string {
    const model = String(rawModel ?? '').trim();
    if (!model) return DEFAULT_MODEL_BY_PROVIDER[provider];

    if (provider === 'openai' && model.startsWith('gemini-')) {
        return DEFAULT_MODEL_BY_PROVIDER.openai;
    }

    if (provider === 'gemini' && model.startsWith('gpt-')) {
        return DEFAULT_MODEL_BY_PROVIDER.gemini;
    }

    if (provider === 'huggingface' && (model.startsWith('gpt-') || model.startsWith('gemini-'))) {
        return DEFAULT_MODEL_BY_PROVIDER.huggingface;
    }

    return model;
}

function parseKeyPool(value?: string | null): string[] {
    if (!value) return [];
    return value
        .split(/[\n,;]+/)
        .map((item) => item.trim())
        .filter(Boolean);
}

function uniqueKeys(keys: string[]): string[] {
    return Array.from(new Set(keys.map((key) => key.trim()).filter(Boolean)));
}

function getGeminiKeys(config: Record<string, unknown>): string[] {
    const configKeys = Array.isArray(config.geminiApiKeys)
        ? config.geminiApiKeys.map((key) => String(key ?? '').trim()).filter(Boolean)
        : [];
    const configSingle = String(config.geminiApiKey || '').trim();
    const envKeys = parseKeyPool(process.env.GEMINI_API_KEYS);
    const envSingle = process.env.GEMINI_API_KEY?.trim() || '';

    return uniqueKeys([
        ...configKeys,
        ...(configSingle ? [configSingle] : []),
        ...envKeys,
        ...(envSingle ? [envSingle] : []),
    ]);
}

function getOpenAIKeys(config: Record<string, unknown>): string[] {
    const configKeys = Array.isArray(config.openaiApiKeys)
        ? config.openaiApiKeys.map((key) => String(key ?? '').trim()).filter(Boolean)
        : [];
    const configSingle = String(config.openaiApiKey || '').trim();
    const envKeys = parseKeyPool(process.env.OPENAI_API_KEYS);
    const envSingle = process.env.OPENAI_API_KEY?.trim() || '';

    return uniqueKeys([
        ...configKeys,
        ...(configSingle ? [configSingle] : []),
        ...envKeys,
        ...(envSingle ? [envSingle] : []),
    ]);
}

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

function parseNewsDraft(reply: string): NewsDraft | null {
    try {
        const parsed = extractJsonObject(reply) as Partial<NewsDraft>;
        const title = String(parsed?.title ?? '').trim();
        const excerpt = String(parsed?.excerpt ?? '').trim();
        const content = String(parsed?.content ?? '').trim();

        if (!title || !content) return null;
        return {
            title,
            excerpt,
            content,
        };
    } catch {
        return null;
    }
}

async function callGeminiChat(
    apiKey: string,
    model: string,
    contents: Array<{ role: string; parts: Array<{ text: string }> }>,
    temperature: number,
    maxOutputTokens: number
): Promise<string> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents,
            generationConfig: {
                temperature,
                maxOutputTokens,
            },
        }),
    });

    if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as {
            error?: { message?: string };
        };
        throw new ProviderApiError(
            `Gemini error ${res.status}: ${err.error?.message || res.statusText}`,
            res.status
        );
    }

    const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    return (
        data.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, I could not generate a response.'
    );
}

async function callOpenAIChat(
    apiKey: string,
    model: string,
    messages: Array<{ role: string; content: string }>,
    temperature: number,
    maxTokens: number
): Promise<string> {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model,
            messages,
            temperature,
            max_tokens: maxTokens,
        }),
    });

    if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as {
            error?: { message?: string };
        };
        throw new ProviderApiError(
            `OpenAI error ${res.status}: ${err.error?.message || res.statusText}`,
            res.status
        );
    }

    const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content || 'Sorry, I could not generate a response.';
}

async function getChatbotConfig(): Promise<Record<string, unknown> | null> {
    try {
        const { rows } = await query<{ setting_value: string }>(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'chatbot_config'"
        );
        if (rows[0]) return JSON.parse(rows[0].setting_value) as Record<string, unknown>;
    } catch {
        // fallback
    }
    return null;
}

async function getClinicContext(message: string): Promise<string> {
    const sections: string[] = [];
    const lowerMsg = message.toLowerCase();

    try {
        if (
            lowerMsg.includes('lekarz') ||
            lowerMsg.includes('doktor') ||
            lowerMsg.includes('zespół') ||
            lowerMsg.includes('doctor') ||
            lowerMsg.includes('team')
        ) {
            const { rows } = await query(
                'SELECT name, title, specialization FROM staff WHERE is_active = 1 ORDER BY order_index ASC LIMIT 10'
            );
            if (rows.length > 0) {
                sections.push(
                    'TEAM:\n' +
                        rows
                            .map(
                                (r) =>
                                    `- ${r.name}: ${r.title}${r.specialization ? ` (${r.specialization})` : ''}`
                            )
                            .join('\n')
                );
            }
        }

        if (
            lowerMsg.includes('zabieg') ||
            lowerMsg.includes('procedur') ||
            lowerMsg.includes('treatment') ||
            lowerMsg.includes('cena') ||
            lowerMsg.includes('price')
        ) {
            const { rows } = await query(
                'SELECT name, category, price, duration_minutes FROM procedures WHERE is_active = 1 ORDER BY category, name LIMIT 20'
            );
            if (rows.length > 0) {
                sections.push(
                    'PROCEDURES:\n' +
                        rows
                            .map(
                                (r) =>
                                    `- ${r.name} (${r.category || 'General'}): ${r.price} PLN, ${r.duration_minutes} min`
                            )
                            .join('\n')
                );
            }
        }

        if (lowerMsg.includes('usługa') || lowerMsg.includes('service')) {
            const { rows } = await query(
                'SELECT name, category, price, duration_minutes FROM services WHERE is_active = 1 ORDER BY category, name LIMIT 15'
            );
            if (rows.length > 0) {
                sections.push(
                    'SERVICES:\n' +
                        rows
                            .map(
                                (r) =>
                                    `- ${r.name} (${r.category || 'General'}): ${r.price} PLN, ${r.duration_minutes} min`
                            )
                            .join('\n')
                );
            }
        }
    } catch {
        // non-critical
    }

    try {
        const clinicKeys = ['clinic_hours', 'clinic_address', 'clinic_phone', 'clinic_email'];
        const placeholders = clinicKeys.map((_, i) => `$${i + 1}`).join(', ');
        const { rows } = await query(
            `SELECT setting_key, setting_value FROM site_settings WHERE setting_key IN (${placeholders})`,
            clinicKeys
        );
        if (rows.length > 0) {
            sections.push(
                'CLINIC INFO:\n' +
                    rows.map((r) => `- ${r.setting_key}: ${r.setting_value}`).join('\n')
            );
        }
    } catch {
        // non-critical
    }

    return sections.join('\n\n');
}

export async function POST(request: NextRequest) {
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit({
        key: `chatbot-message:${clientIp}`,
        limit: 20,
        windowMs: 60_000,
    });

    if (!rateLimit.allowed) {
        return Response.json(
            {
                success: false,
                error: 'Too many requests. Please try again later.',
            },
            {
                status: 429,
                headers: {
                    'Retry-After': String(rateLimit.retryAfterSeconds),
                },
            }
        );
    }

    try {
        const body = (await request.json()) as {
            message?: string;
            conversationHistory?: Array<{ role: string; content?: string }>;
            mode?: 'chat' | 'news_draft';
            provider?: ChatbotProvider;
        };

        const userMessage = String(body.message ?? '').trim();
        if (!userMessage) {
            return error('Message is required', 400);
        }

        const config = await getChatbotConfig();
        if (!config || !config.enabled) {
            return error('Chatbot is not enabled', 503);
        }

        const requestedProvider = body.provider ? normalizeProvider(body.provider) : null;
        const provider = requestedProvider ?? normalizeProvider(config.provider);
        const model = resolveModelForProvider(provider, config.model);
        const mode = body.mode === 'news_draft' ? 'news_draft' : 'chat';
        const temperature = mode === 'news_draft' ? 0.4 : Number(config.temperature ?? 0.7);
        const maxTokens =
            mode === 'news_draft'
                ? Math.max(Number(config.maxTokens ?? 1024), 3072)
                : Number(config.maxTokens ?? 1024);

        const clinicContext = await getClinicContext(userMessage);
        const defaultPrompt =
            'You are a helpful assistant for Art Medical Center, a luxury aesthetic medicine clinic in Szczecin, Poland.';
        const systemPrompt = String(config.systemPrompt || defaultPrompt);

        const effectiveSystemPrompt =
            mode === 'news_draft'
                ? `${systemPrompt}

You are also a senior medical copywriter for AMC.
When asked for an article draft, respond ONLY with valid JSON in this exact shape:
{"title":"...","excerpt":"...","content":"..."}
Rules:
- language: Polish
- create complete article content (minimum 6 rich paragraphs)
- use professional, ethical medical tone
- no guaranteed outcomes
- no markdown, no extra keys, no explanations`
                : systemPrompt;

        let reply: string;

        if (provider === 'gemini') {
            const apiKeys = getGeminiKeys(config);
            if (apiKeys.length === 0) {
                return error('Gemini API key not configured', 503);
            }

            const contents = [];
            if (mode !== 'news_draft' && body.conversationHistory) {
                for (const msg of body.conversationHistory) {
                    contents.push({
                        role: msg.role === 'assistant' ? 'model' : 'user',
                        parts: [{ text: msg.content || '' }],
                    });
                }
            }

            const fullPrompt = clinicContext
                ? `${effectiveSystemPrompt}\n\nCLINIC CONTEXT:\n${clinicContext}\n\nUSER: ${userMessage}`
                : `${effectiveSystemPrompt}\n\nUSER: ${userMessage}`;

            contents.push({ role: 'user', parts: [{ text: fullPrompt }] });

            let lastProviderError: ProviderApiError | null = null;
            reply = '';
            for (let i = 0; i < apiKeys.length; i += 1) {
                try {
                    reply = await callGeminiChat(
                        apiKeys[i],
                        model,
                        contents,
                        temperature,
                        maxTokens
                    );
                    break;
                } catch (providerError) {
                    if (
                        providerError instanceof ProviderApiError &&
                        providerError.status === 429 &&
                        i < apiKeys.length - 1
                    ) {
                        log.warn('Chatbot Gemini quota reached, switching API key', {
                            route: '/api/chatbot/message',
                            keyIndex: i,
                            availableKeys: apiKeys.length,
                        });
                        lastProviderError = providerError;
                        continue;
                    }
                    throw providerError;
                }
            }

            if (!reply) {
                throw lastProviderError || new ProviderApiError('Gemini quota exhausted', 429);
            }
        } else if (provider === 'openai') {
            const apiKeys = getOpenAIKeys(config);
            if (apiKeys.length === 0) {
                return error('OpenAI API key not configured', 503);
            }

            const messages = [
                {
                    role: 'system',
                    content:
                        effectiveSystemPrompt +
                        (clinicContext ? `\n\nCLINIC CONTEXT:\n${clinicContext}` : ''),
                },
                ...(mode !== 'news_draft'
                    ? (body.conversationHistory || []).map((m) => ({
                          role: m.role,
                          content: m.content || '',
                      }))
                    : []),
                { role: 'user', content: userMessage },
            ];

            let lastProviderError: ProviderApiError | null = null;
            reply = '';
            for (let i = 0; i < apiKeys.length; i += 1) {
                try {
                    reply = await callOpenAIChat(
                        apiKeys[i],
                        model,
                        messages,
                        temperature,
                        maxTokens
                    );
                    break;
                } catch (providerError) {
                    if (
                        providerError instanceof ProviderApiError &&
                        providerError.status === 429 &&
                        i < apiKeys.length - 1
                    ) {
                        log.warn('Chatbot OpenAI quota reached, switching API key', {
                            route: '/api/chatbot/message',
                            keyIndex: i,
                            availableKeys: apiKeys.length,
                        });
                        lastProviderError = providerError;
                        continue;
                    }
                    throw providerError;
                }
            }

            if (!reply) {
                throw lastProviderError || new ProviderApiError('OpenAI quota exhausted', 429);
            }
        } else {
            return error('Selected AI provider is not yet supported by this backend', 503);
        }

        try {
            await query(
                'INSERT INTO chatbot_conversations (user_message, assistant_reply) VALUES ($1, $2)',
                [userMessage, reply]
            );
        } catch {
            // non-critical
        }

        if (mode === 'news_draft') {
            const draft = parseNewsDraft(reply);
            return success({ reply, model, draft });
        }

        return success({ reply, model });
    } catch (e) {
        log.error('Chatbot error', {
            route: '/api/chatbot/message',
            error: e,
        });
        if (e instanceof ProviderApiError) {
            return error(e.message, e.status);
        }
        return error(e instanceof Error ? e.message : 'Chatbot error', 500);
    }
}

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
