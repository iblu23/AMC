import { log } from '@/lib/logger';
import {
    callHuggingFaceChat,
    collectHuggingFaceApiKeys,
    extractJsonPayload,
    ProviderApiError,
    resolveHuggingFaceModel,
    uniqueKeys,
} from '@/ai/huggingface';
import { getChatbotConfig } from '@/server/services/chatbot';

const MAX_RETRIES = 2;
const TIMEOUT_MS = 90000; // Increased to 90s to account for model loading + generation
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
    /** When set, sent as chat `system` role (user message stays `prompt`). */
    systemPrompt?: string;
}

export async function getHuggingFaceApiKey(): Promise<string | null> {
    const keys = await getHuggingFaceApiKeys();
    return keys[0] || null;
}

export async function getHuggingFaceApiKeys(): Promise<string[]> {
    const config = await getChatbotConfig();
    return collectHuggingFaceApiKeys(config ?? undefined);
}

async function getConfiguredHfModel(): Promise<string> {
    const config = await getChatbotConfig();
    return resolveHuggingFaceModel(config?.model, DEFAULT_HF_MODEL);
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

                const systemPrompt = config?.systemPrompt?.trim();
                const messages =
                    systemPrompt && systemPrompt.length > 0
                        ? [
                              { role: 'system', content: systemPrompt },
                              { role: 'user', content: prompt },
                          ]
                        : [{ role: 'user', content: prompt }];

                const text = await callHuggingFaceChat(
                    activeKey,
                    model,
                    messages,
                    config?.temperature ?? 0.1,
                    config?.maxOutputTokens ?? 2048,
                    controller.signal
                );

                clearTimeout(timeoutId);

                if (!text || !text.trim()) {
                    log.warn('Hugging Face returned empty response', {
                        route: '/api/ai/huggingface',
                        attempt,
                        maxRetries: MAX_RETRIES,
                        model,
                    });
                    if (attempt < MAX_RETRIES) {
                        await new Promise((resolve) => setTimeout(resolve, 1000));
                        continue;
                    }
                    throw new HuggingFaceError(
                        'Hugging Face returned empty response after all retries. The model may be overloaded or the prompt may be too complex.',
                        'empty_response'
                    );
                }

                const cleanText = text
                    .replace(/```json\s*/g, '')
                    .replace(/```\s*/g, '')
                    .trim();

                try {
                    return extractJsonPayload(cleanText);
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
                        attempt,
                        model,
                    });

                    if (attempt < MAX_RETRIES) {
                        await new Promise((resolve) => setTimeout(resolve, 500));
                        continue;
                    }
                    throw new HuggingFaceError(
                        `Invalid JSON in Hugging Face response after ${MAX_RETRIES + 1} attempts. The model may not be following JSON formatting instructions correctly.`,
                        'parse_error'
                    );
                }
            } catch (error) {
                if (error instanceof ProviderApiError) {
                    if (error.status === 429) {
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

                    // Retry transient 5xx errors (e.g. HF 503 "model loading")
                    if (error.status >= 500 && attempt < MAX_RETRIES) {
                        const delay = Math.min(3000 * (attempt + 1), 9000);
                        log.warn('Hugging Face transient error, retrying', {
                            route: '/api/ai/huggingface',
                            status: error.status,
                            attempt,
                            delay,
                        });
                        await new Promise((resolve) => setTimeout(resolve, delay));
                        continue;
                    }

                    throw new HuggingFaceError(
                        error.message,
                        error.status === 429 ? 'rate_limit' : 'api_error'
                    );
                }

                const isAbort = error instanceof Error && error.name === 'AbortError';
                if (attempt < MAX_RETRIES && isAbort) {
                    log.warn('Hugging Face request timed out, retrying', {
                        route: '/api/ai/huggingface',
                        attempt,
                        timeoutMs: TIMEOUT_MS,
                        model,
                    });
                    continue;
                }
                if (attempt >= MAX_RETRIES) {
                    if (isAbort) {
                        throw new HuggingFaceError(
                            `Hugging Face request timed out after ${TIMEOUT_MS}ms and ${MAX_RETRIES + 1} attempts. The model may be experiencing cold start delays or overload.`,
                            'timeout'
                        );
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
