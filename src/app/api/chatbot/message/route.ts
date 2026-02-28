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

type ChatbotProvider = 'huggingface';

type NewsDraft = {
    title: string;
    excerpt: string;
    content: string;
};

type SupportedLocale = 'pl' | 'en' | 'de';
const SUPPORTED_LOCALES: SupportedLocale[] = ['pl', 'en', 'de'];

const DEFAULT_HUGGINGFACE_MODEL = 'Qwen/Qwen2.5-72B-Instruct';

function normalizeLocale(value: unknown): SupportedLocale | null {
    if (!value) return null;
    const locale = String(value).trim().toLowerCase().split('-')[0];
    return SUPPORTED_LOCALES.includes(locale as SupportedLocale)
        ? (locale as SupportedLocale)
        : null;
}

function localeToLanguageName(locale: SupportedLocale): string {
    if (locale === 'en') return 'English';
    if (locale === 'de') return 'German';
    return 'Polish';
}

function extractLocaleFromPath(pathname?: string | null): SupportedLocale | null {
    if (!pathname) return null;
    const match = pathname.match(/^\/(pl|en|de)(?=\/|$)/i);
    return normalizeLocale(match?.[1]);
}

function resolveAdminLocale(inputLocale: unknown, request: NextRequest): SupportedLocale | null {
    const directLocale = normalizeLocale(inputLocale);
    if (directLocale) return directLocale;

    const referer = request.headers.get('referer');
    if (!referer) return null;

    try {
        const refererUrl = new URL(referer);
        return extractLocaleFromPath(refererUrl.pathname);
    } catch {
        return null;
    }
}

function resolveModelForProvider(provider: ChatbotProvider, rawModel: unknown): string {
    const model = String(rawModel ?? '').trim();
    if (!model) return DEFAULT_HUGGINGFACE_MODEL;

    if (model === 'mistralai/Mistral-7B-Instruct-v0.3') {
        return DEFAULT_HUGGINGFACE_MODEL;
    }

    if (provider === 'huggingface' && !model.includes('/')) {
        return DEFAULT_HUGGINGFACE_MODEL;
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

function getHuggingFaceKeys(config: Record<string, unknown>): string[] {
    const configKeys = Array.isArray(config.huggingfaceApiKeys)
        ? config.huggingfaceApiKeys.map((key) => String(key ?? '').trim()).filter(Boolean)
        : [];
    const configSingle = String(config.huggingfaceApiKey || '').trim();
    const envKeys = parseKeyPool(process.env.HF_TOKENS || process.env.HUGGINGFACE_API_KEYS);
    const envSingle = process.env.HF_TOKEN?.trim() || process.env.HUGGINGFACE_API_KEY?.trim() || '';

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

function createFallbackNewsDraft(rawReply: string, topic: string): NewsDraft | null {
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

async function repairNewsDraftWithModel(input: {
    provider: ChatbotProvider;
    model: string;
    config: Record<string, unknown>;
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

async function callHuggingFaceChat(
    apiKey: string,
    model: string,
    messages: Array<{ role: string; content: string }>,
    temperature: number,
    maxTokens: number
): Promise<string> {
    const res = await fetch('https://router.huggingface.co/v1/chat/completions', {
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
        const errBody = (await res.json().catch(() => ({}))) as {
            error?: unknown;
        };
        const details =
            typeof errBody.error === 'string'
                ? errBody.error
                : JSON.stringify(errBody.error ?? errBody);

        if (res.status === 400 && details.toLowerCase().includes('not a chat model')) {
            const prompt = messages
                .map((message) => `${message.role.toUpperCase()}: ${message.content}`)
                .join('\n\n');

            const completionRes = await fetch('https://router.huggingface.co/v1/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    model,
                    prompt,
                    temperature,
                    max_tokens: maxTokens,
                }),
            });

            if (!completionRes.ok) {
                const completionErr = (await completionRes.json().catch(() => ({}))) as {
                    error?: unknown;
                };
                const completionDetails =
                    typeof completionErr.error === 'string'
                        ? completionErr.error
                        : JSON.stringify(completionErr.error ?? completionErr);
                throw new ProviderApiError(
                    `Hugging Face error ${completionRes.status}: ${completionDetails || completionRes.statusText}`,
                    completionRes.status
                );
            }

            const completionData = (await completionRes.json()) as {
                choices?: Array<{ text?: string }>;
                error?: string;
            };

            const completionText = completionData.choices?.[0]?.text?.trim();
            if (completionText) return completionText;

            if (completionData.error) {
                throw new ProviderApiError(`Hugging Face error: ${completionData.error}`, 502);
            }

            return 'Sorry, I could not generate a response.';
        }

        throw new ProviderApiError(
            `Hugging Face error ${res.status}: ${details || res.statusText}`,
            res.status
        );
    }

    const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        error?: string;
    };

    const content = data.choices?.[0]?.message?.content?.trim();
    if (content) return content;

    if (data.error) {
        throw new ProviderApiError(`Hugging Face error: ${data.error}`, 502);
    }

    return 'Sorry, I could not generate a response.';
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
            mode?: 'chat' | 'news_draft' | 'article_enhance';
            provider?: ChatbotProvider;
            source?: 'frontend_chatbot' | 'admin' | 'internal';
            locale?: string;
        };

        const userMessage = String(body.message ?? '').trim();
        if (!userMessage) {
            return error('Message is required', 400);
        }

        const config = await getChatbotConfig();
        if (!config || !config.enabled) {
            return error('Chatbot is not enabled', 503);
        }

        const provider = 'huggingface' as ChatbotProvider;
        const model = resolveModelForProvider(provider, config.model);
        const referer = request.headers.get('referer') || '';
        const isAdminRequest = body.source === 'admin' || /\/admin(?:\/|$)/i.test(referer);
        const adminLocale = isAdminRequest ? resolveAdminLocale(body.locale, request) : null;
        const targetLanguage = adminLocale ? localeToLanguageName(adminLocale) : null;
        const mode =
            body.mode === 'news_draft'
                ? 'news_draft'
                : body.mode === 'article_enhance'
                  ? 'article_enhance'
                  : 'chat';
        const temperature =
            mode === 'news_draft' || mode === 'article_enhance'
                ? 0.4
                : Number(config.temperature ?? 0.7);
        const maxTokens =
            mode === 'news_draft' || mode === 'article_enhance'
                ? Math.max(Number(config.maxTokens ?? 1024), 3072)
                : Number(config.maxTokens ?? 1024);

        const clinicContext = await getClinicContext(userMessage);
        const defaultChatbotPrompt =
            'You are a helpful assistant for Art Medical Center, a luxury aesthetic medicine clinic in Szczecin, Poland.';
        const defaultAssistantPrompt =
            'You are the backend AI Assistant for Art Medical Center (AMC). Process user queries using clinic data, generate accurate responses, handle RAG context, and maintain conversation coherence. Apply medical safety guardrails to all outputs.';

        const chatbotSystemPrompt = String(config.systemPrompt || defaultChatbotPrompt);
        const assistantSystemPrompt = String(
            config.assistantSystemPrompt || defaultAssistantPrompt
        );

        const combinedSystemPrompt = `[AI ASSISTANT INSTRUCTIONS]\n${assistantSystemPrompt}\n\n[CHATBOT PERSONA & RULES]\n${chatbotSystemPrompt}`;
        const adminLanguageRule = targetLanguage
            ? `\n\n[ADMIN DASHBOARD LANGUAGE RULE]\nThe admin selected language is ${targetLanguage}. Always respond in ${targetLanguage}. Do not switch languages unless the admin explicitly asks to change language.`
            : '';

        const effectiveSystemPrompt =
            mode === 'news_draft'
                ? `${combinedSystemPrompt}${adminLanguageRule}

You are also a senior medical copywriter for AMC.
When asked for an article draft, respond ONLY with valid JSON in this exact shape:
{"title":"...","excerpt":"...","content":"..."}
Rules:
- language: ${targetLanguage || 'Polish'}
- create complete article content (minimum 6 rich paragraphs)
- use professional, ethical medical tone
- no guaranteed outcomes
- no markdown, no extra keys, no explanations`
                : mode === 'article_enhance'
                  ? `${combinedSystemPrompt}${adminLanguageRule}

You are a senior medical editor and copywriter for Art Medical Center.
Your task is to enhance and improve an existing article while preserving its original meaning, key information, and structure.
Respond ONLY with valid JSON in this exact shape:
{"title":"...","excerpt":"...","content":"..."}
Rules:
- language: ${targetLanguage || 'Polish'}
- improve writing quality, grammar, style, and clarity
- enhance factual accuracy of medical statements
- refine sentence structure and paragraph flow
- add better transitions between paragraphs
- preserve all original key information and meaning
- use professional, ethical medical tone
- no guaranteed medical outcomes
- no markdown in the content field, use HTML tags for formatting (<p>, <h2>, <h3>, <strong>, <em>, <ul>, <li>)
- no extra keys, no explanations outside the JSON`
                  : `${combinedSystemPrompt}${adminLanguageRule}`;

        const apiKeys = getHuggingFaceKeys(config);
        if (apiKeys.length === 0) {
            return error('Hugging Face API key not configured', 503);
        }

        const messages = [
            {
                role: 'system',
                content:
                    effectiveSystemPrompt +
                    (clinicContext ? `\n\nCLINIC CONTEXT:\n${clinicContext}` : ''),
            },
            ...(mode !== 'news_draft' && mode !== 'article_enhance'
                ? (body.conversationHistory || []).map((m) => ({
                      role: m.role,
                      content: m.content || '',
                  }))
                : []),
            { role: 'user', content: userMessage },
        ];

        let reply = '';
        let lastProviderError: ProviderApiError | null = null;
        for (let i = 0; i < apiKeys.length; i += 1) {
            try {
                reply = await callHuggingFaceChat(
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
                    log.warn('Chatbot Hugging Face quota reached, switching API key', {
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
            throw lastProviderError || new ProviderApiError('Hugging Face quota exhausted', 429);
        }

        const shouldPersistConversation = mode === 'chat' && body.source === 'frontend_chatbot';

        if (shouldPersistConversation) {
            try {
                await query(
                    'INSERT INTO chatbot_conversations (user_message, assistant_reply) VALUES ($1, $2)',
                    [userMessage, reply]
                );
            } catch {
                // non-critical
            }
        }

        if (mode === 'news_draft' || mode === 'article_enhance') {
            let draft = parseNewsDraft(reply);

            if (!draft) {
                const repairedReply = await repairNewsDraftWithModel({
                    provider,
                    model,
                    config,
                    malformedReply: reply,
                });

                if (repairedReply) {
                    reply = repairedReply;
                    draft = parseNewsDraft(reply);
                }
            }

            if (!draft) {
                draft = createFallbackNewsDraft(reply, userMessage);
            }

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
