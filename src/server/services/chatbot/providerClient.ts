/**
 * Chatbot service – HuggingFace provider client.
 *
 * Encapsulates all external API communication with HuggingFace,
 * including key-pool rotation and chat/completion fallback.
 */

import { log } from '@/lib/logger';
import {
    type ChatbotConfig,
    type ChatbotProvider,
    DEFAULT_HUGGINGFACE_MODEL,
    ProviderApiError,
} from './types';

/* ------------------------------------------------------------------ */
/*  Key management                                                    */
/* ------------------------------------------------------------------ */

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

export function getHuggingFaceKeys(config: ChatbotConfig): string[] {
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

/* ------------------------------------------------------------------ */
/*  Model resolution                                                  */
/* ------------------------------------------------------------------ */

export function resolveModelForProvider(provider: ChatbotProvider, rawModel: unknown): string {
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

/* ------------------------------------------------------------------ */
/*  HuggingFace chat API                                              */
/* ------------------------------------------------------------------ */

export async function callHuggingFaceChat(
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

        /* Fallback to completions endpoint for non-chat models */
        if (res.status === 400 && details.toLowerCase().includes('not a chat model')) {
            return callHuggingFaceCompletion(apiKey, model, messages, temperature, maxTokens);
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

/* ------------------------------------------------------------------ */
/*  Completions fallback                                              */
/* ------------------------------------------------------------------ */

async function callHuggingFaceCompletion(
    apiKey: string,
    model: string,
    messages: Array<{ role: string; content: string }>,
    temperature: number,
    maxTokens: number
): Promise<string> {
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

/* ------------------------------------------------------------------ */
/*  Key-pool rotation                                                 */
/* ------------------------------------------------------------------ */

export async function callProviderWithKeyRotation(
    apiKeys: string[],
    model: string,
    messages: Array<{ role: string; content: string }>,
    temperature: number,
    maxTokens: number
): Promise<string> {
    let reply = '';
    let lastProviderError: ProviderApiError | null = null;

    for (let i = 0; i < apiKeys.length; i += 1) {
        try {
            reply = await callHuggingFaceChat(apiKeys[i], model, messages, temperature, maxTokens);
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

    return reply;
}
