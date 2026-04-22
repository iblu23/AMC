import { log } from '@/lib/logger';
import { jsonrepair } from 'jsonrepair';

export const DEFAULT_HUGGINGFACE_MODEL = 'Qwen/Qwen2.5-72B-Instruct';
const DEPRECATED_HUGGINGFACE_MODEL = 'mistralai/Mistral-7B-Instruct-v0.3';
const COMPLETIONS_FALLBACK_MARKER = 'not a chat model';

export interface HuggingFaceKeyConfig {
    huggingfaceApiKey?: string;
    huggingfaceApiKeys?: string[];
}

export interface HuggingFaceChatMessage {
    role: string;
    content: string;
}

export class ProviderApiError extends Error {
    status: number;

    constructor(message: string, status: number) {
        super(message);
        this.name = 'ProviderApiError';
        this.status = status;
    }
}

export function parseHuggingFaceKeyPool(value?: string | null): string[] {
    if (!value) return [];

    return value
        .split(/[\n,;]+/)
        .map((item) => item.trim())
        .filter(Boolean);
}

export function uniqueKeys(keys: string[]): string[] {
    return Array.from(new Set(keys.map((key) => key.trim()).filter(Boolean)));
}

export function collectHuggingFaceApiKeys(config?: HuggingFaceKeyConfig | null): string[] {
    const configKeys = Array.isArray(config?.huggingfaceApiKeys)
        ? config.huggingfaceApiKeys.map((key) => String(key ?? '').trim()).filter(Boolean)
        : [];
    const configSingle = String(config?.huggingfaceApiKey || '').trim();
    const envKeys = parseHuggingFaceKeyPool(
        process.env.HF_TOKENS || process.env.HUGGINGFACE_API_KEYS
    );
    const envSingle = process.env.HF_TOKEN?.trim() || process.env.HUGGINGFACE_API_KEY?.trim() || '';

    return uniqueKeys([
        ...configKeys,
        ...(configSingle ? [configSingle] : []),
        ...envKeys,
        ...(envSingle ? [envSingle] : []),
    ]);
}

export function resolveHuggingFaceModel(
    rawModel: unknown,
    defaultModel = DEFAULT_HUGGINGFACE_MODEL
): string {
    const model = String(rawModel ?? '').trim();
    if (!model) return defaultModel;

    if (model === DEPRECATED_HUGGINGFACE_MODEL) {
        return defaultModel;
    }

    if (!model.includes('/')) {
        return defaultModel;
    }

    return model;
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

export function extractJsonPayload(input: string): unknown {
    const withoutCodeFences = input
        .replace(/```(?:json)?\s*/gi, '')
        .replace(/```/g, '')
        .trim();

    const tryParseWithRepair = (candidate: string): unknown => {
        try {
            return JSON.parse(candidate);
        } catch {
            const repaired = jsonrepair(candidate);
            return JSON.parse(repaired);
        }
    };

    try {
        return tryParseWithRepair(withoutCodeFences);
    } catch {
        // Continue with bounded extraction fallbacks.
    }

    for (let index = 0; index < withoutCodeFences.length; index += 1) {
        const char = withoutCodeFences[index];
        if (char !== '{' && char !== '[') {
            continue;
        }
        const jsonSegment = extractBalancedJsonSegment(withoutCodeFences, index);
        if (!jsonSegment) {
            continue;
        }
        try {
            return tryParseWithRepair(jsonSegment);
        } catch {
            // Continue scanning for the next potential segment.
        }
    }

    throw new Error('Invalid JSON in Hugging Face response');
}

async function callHuggingFaceCompletion(
    apiKey: string,
    model: string,
    messages: HuggingFaceChatMessage[],
    temperature: number,
    maxTokens: number,
    signal?: AbortSignal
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
        signal,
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

export async function callHuggingFaceChat(
    apiKey: string,
    model: string,
    messages: HuggingFaceChatMessage[],
    temperature: number,
    maxTokens: number,
    signal?: AbortSignal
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
        signal,
    });

    if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
            error?: unknown;
        };
        const details =
            typeof errBody.error === 'string'
                ? errBody.error
                : JSON.stringify(errBody.error ?? errBody);

        if (res.status === 400 && details.toLowerCase().includes(COMPLETIONS_FALLBACK_MARKER)) {
            return callHuggingFaceCompletion(
                apiKey,
                model,
                messages,
                temperature,
                maxTokens,
                signal
            );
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

export async function callProviderWithKeyRotation(input: {
    apiKeys: string[];
    model: string;
    messages: HuggingFaceChatMessage[];
    temperature: number;
    maxTokens: number;
    route: string;
    signal?: AbortSignal;
}): Promise<string> {
    let reply = '';
    let lastProviderError: ProviderApiError | null = null;

    for (let index = 0; index < input.apiKeys.length; index += 1) {
        try {
            reply = await callHuggingFaceChat(
                input.apiKeys[index],
                input.model,
                input.messages,
                input.temperature,
                input.maxTokens,
                input.signal
            );
            break;
        } catch (providerError) {
            if (
                providerError instanceof ProviderApiError &&
                providerError.status === 429 &&
                index < input.apiKeys.length - 1
            ) {
                log.warn('Hugging Face quota reached, switching API key', {
                    route: input.route,
                    keyIndex: index,
                    availableKeys: input.apiKeys.length,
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
