import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';

const MAX_RETRIES = 2;
const TIMEOUT_MS = 30000;
const DEFAULT_HF_MODEL = 'Qwen/Qwen2.5-7B-Instruct';

export type HuggingFaceErrorCode =
    | 'rate_limit'
    | 'timeout'
    | 'parse_error'
    | 'api_error'
    | 'empty_response';

export class HuggingFaceError extends Error {
    code: HuggingFaceErrorCode;
    constructor(message: string, code: HuggingFaceErrorCode) {
        super(message);
        this.name = 'HuggingFaceError';
        this.code = code;
    }
}

export interface HuggingFaceConfig {
    maxOutputTokens?: number;
    temperature?: number;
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

function extractJSON(input: string): unknown {
    const withoutCodeFences = input
        .replace(/```(?:json)?\s*/gi, '')
        .replace(/```/g, '')
        .trim();

    try {
        return JSON.parse(withoutCodeFences);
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
            return JSON.parse(jsonSegment);
        } catch {
            // Continue scanning for the next potential segment.
        }
    }

    throw new Error('Invalid JSON in Hugging Face response');
}

export async function getHuggingFaceApiKey(): Promise<string | null> {
    const keys = await getHuggingFaceApiKeys();
    return keys[0] || null;
}

export async function getHuggingFaceApiKeys(): Promise<string[]> {
    const envKeys = parseKeyPool(process.env.HF_TOKENS || process.env.HUGGINGFACE_API_KEYS);
    const envSingle =
        process.env.HF_TOKEN?.trim() || process.env.HUGGINGFACE_API_KEY?.trim() || undefined;
    const collectedKeys: string[] = [...envKeys, ...(envSingle ? [envSingle] : [])];

    try {
        const { rows } = await query<{ setting_value: string }>(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'chatbot_config'"
        );
        if (rows[0]) {
            const config = JSON.parse(rows[0].setting_value) as {
                huggingfaceApiKey?: string;
                huggingfaceApiKeys?: string[];
            };

            if (Array.isArray(config.huggingfaceApiKeys)) {
                collectedKeys.push(
                    ...config.huggingfaceApiKeys
                        .map((key) => String(key ?? '').trim())
                        .filter(Boolean)
                );
            }

            if (config.huggingfaceApiKey) {
                collectedKeys.push(String(config.huggingfaceApiKey).trim());
            }
        }
    } catch {
        // Ignore DB config parsing issues.
    }

    return uniqueKeys(collectedKeys);
}

async function getConfiguredHfModel(): Promise<string> {
    try {
        const { rows } = await query<{ setting_value: string }>(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'chatbot_config'"
        );
        if (rows[0]) {
            const config = JSON.parse(rows[0].setting_value) as {
                model?: string;
            };
            const model = String(config.model ?? '').trim();
            if (model) {
                if (model === 'mistralai/Mistral-7B-Instruct-v0.3') return DEFAULT_HF_MODEL;
                return model;
            }
        }
    } catch {
        // Ignore DB config parsing issues.
    }

    return DEFAULT_HF_MODEL;
}

export async function callHuggingFaceWithRetries(
    apiKey: string,
    prompt: string,
    config?: HuggingFaceConfig
): Promise<unknown> {
    const model = await getConfiguredHfModel();
    const pool = await getHuggingFaceApiKeys();
    const allKeys = uniqueKeys([apiKey, ...pool]);

    if (allKeys.length === 0) {
        throw new HuggingFaceError('Hugging Face API key not configured', 'api_error');
    }

    for (let keyIndex = 0; keyIndex < allKeys.length; keyIndex += 1) {
        const activeKey = allKeys[keyIndex];
        let shouldSwitchKey = false;

        for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

                const response = await fetch('https://router.huggingface.co/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${activeKey}`,
                    },
                    body: JSON.stringify({
                        model,
                        messages: [{ role: 'user', content: prompt }],
                        temperature: config?.temperature ?? 0.1,
                        max_tokens: config?.maxOutputTokens ?? 2048,
                        response_format: { type: 'json_object' },
                    }),
                    signal: controller.signal,
                });

                clearTimeout(timeoutId);

                if (!response.ok) {
                    const payload = (await response.json().catch(() => ({}))) as {
                        error?: unknown;
                    };
                    const details =
                        typeof payload.error === 'string'
                            ? payload.error
                            : JSON.stringify(payload.error ?? payload);

                    if (
                        response.status === 400 &&
                        details.toLowerCase().includes('not a chat model')
                    ) {
                        const completionResponse = await fetch(
                            'https://router.huggingface.co/v1/completions',
                            {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    Authorization: `Bearer ${activeKey}`,
                                },
                                body: JSON.stringify({
                                    model,
                                    prompt,
                                    temperature: config?.temperature ?? 0.1,
                                    max_tokens: config?.maxOutputTokens ?? 2048,
                                }),
                                signal: controller.signal,
                            }
                        );

                        if (!completionResponse.ok) {
                            const completionPayload = (await completionResponse
                                .json()
                                .catch(() => ({}))) as {
                                error?: unknown;
                            };
                            const completionDetails =
                                typeof completionPayload.error === 'string'
                                    ? completionPayload.error
                                    : JSON.stringify(completionPayload.error ?? completionPayload);
                            throw new HuggingFaceError(
                                `Hugging Face API error (${completionResponse.status}): ${completionDetails || completionResponse.statusText}`,
                                completionResponse.status === 429 ? 'rate_limit' : 'api_error'
                            );
                        }

                        const completionPayload = (await completionResponse.json()) as {
                            choices?: Array<{ text?: string }>;
                        };
                        const completionText = completionPayload.choices?.[0]?.text;
                        if (!completionText || !completionText.trim()) {
                            throw new HuggingFaceError(
                                'Hugging Face returned empty response after fallback',
                                'empty_response'
                            );
                        }

                        return extractJSON(completionText.trim());
                    }

                    if (response.status === 429) {
                        if (keyIndex < allKeys.length - 1) {
                            shouldSwitchKey = true;
                            log.warn('Hugging Face quota reached, switching API key', {
                                route: '/api/ai/huggingface',
                                keyIndex,
                                availableKeys: allKeys.length,
                            });
                            break;
                        }
                        if (attempt < MAX_RETRIES) {
                            const delay = Math.min(2000 * (attempt + 1), 6000);
                            await new Promise((resolve) => setTimeout(resolve, delay));
                            continue;
                        }
                    }

                    throw new HuggingFaceError(
                        `Hugging Face API error (${response.status}): ${details || response.statusText}`,
                        response.status === 429 ? 'rate_limit' : 'api_error'
                    );
                }

                const payload = (await response.json()) as {
                    choices?: Array<{ message?: { content?: string } }>;
                };
                const text = payload.choices?.[0]?.message?.content;

                if (!text || !text.trim()) {
                    if (attempt < MAX_RETRIES) {
                        await new Promise((resolve) => setTimeout(resolve, 1000));
                        continue;
                    }
                    throw new HuggingFaceError(
                        'Hugging Face returned empty response after all retries',
                        'empty_response'
                    );
                }

                const cleanText = text
                    .replace(/```json\s*/g, '')
                    .replace(/```\s*/g, '')
                    .trim();

                try {
                    return extractJSON(cleanText);
                } catch (extractError) {
                    const errorDetails =
                        extractError instanceof Error
                            ? extractError.message
                            : 'Unknown extract error';
                    log.warn('JSON extraction failed', {
                        route: '/api/ai/huggingface',
                        cleanTextLength: cleanText.length,
                        cleanTextPreview: cleanText.substring(0, 500),
                        extractError: errorDetails,
                    });

                    if (attempt < MAX_RETRIES) {
                        await new Promise((resolve) => setTimeout(resolve, 500));
                        continue;
                    }
                    throw new HuggingFaceError(
                        'Invalid JSON in Hugging Face response',
                        'parse_error'
                    );
                }
            } catch (error) {
                const isAbort = error instanceof Error && error.name === 'AbortError';
                if (attempt < MAX_RETRIES && isAbort) {
                    continue;
                }
                if (attempt >= MAX_RETRIES) {
                    if (isAbort) {
                        throw new HuggingFaceError('Hugging Face request timed out', 'timeout');
                    }
                    throw error;
                }
            }
        }

        if (shouldSwitchKey) {
            continue;
        }
    }

    throw new HuggingFaceError('Failed to process Hugging Face response', 'api_error');
}
