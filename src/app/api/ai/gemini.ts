import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';

const MAX_RETRIES = 2;
const TIMEOUT_MS = 30000;

export type GeminiErrorCode =
    | 'rate_limit'
    | 'timeout'
    | 'parse_error'
    | 'api_error'
    | 'empty_response';

export class GeminiError extends Error {
    code: GeminiErrorCode;
    constructor(message: string, code: GeminiErrorCode) {
        super(message);
        this.name = 'GeminiError';
        this.code = code;
    }
}

export interface GeminiConfig {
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

/**
 * Extracts valid JSON from a string that might contain markdown code blocks,
 * partial JSON, or other formatting issues.
 */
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

    // First parse the full text exactly as returned.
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

    throw new Error('Invalid JSON in Gemini response');
}

export async function getGeminiApiKey(): Promise<string | null> {
    const keys = await getGeminiApiKeys();
    return keys[0] || null;
}

export async function getGeminiApiKeys(): Promise<string[]> {
    const envKeys = parseKeyPool(process.env.GEMINI_API_KEYS);
    const envSingle = process.env.GEMINI_API_KEY?.trim();
    const collectedKeys: string[] = [...envKeys, ...(envSingle ? [envSingle] : [])];

    try {
        const { rows } = await query<{ setting_value: string }>(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'chatbot_config'"
        );
        if (rows[0]) {
            const config = JSON.parse(rows[0].setting_value) as {
                geminiApiKey?: string;
                geminiApiKeys?: string[];
            };
            if (Array.isArray(config.geminiApiKeys)) {
                collectedKeys.push(
                    ...config.geminiApiKeys.map((key) => String(key ?? '').trim()).filter(Boolean)
                );
            }
            if (config.geminiApiKey) {
                collectedKeys.push(config.geminiApiKey.trim());
            }
        }
    } catch {
        // Ignore DB config parsing issues.
    }

    return uniqueKeys(collectedKeys);
}

export async function callGeminiWithRetries(
    apiKey: string,
    prompt: string,
    config?: GeminiConfig
): Promise<unknown> {
    const model = 'gemini-2.5-flash';
    const pool = await getGeminiApiKeys();
    const allKeys = uniqueKeys([apiKey, ...pool]);

    if (allKeys.length === 0) {
        throw new GeminiError('Gemini API key not configured', 'api_error');
    }

    const requestBody = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
            temperature: config?.temperature ?? 0.1,
            maxOutputTokens: config?.maxOutputTokens ?? 2048,
            responseMimeType: 'application/json',
        },
    };

    for (let keyIndex = 0; keyIndex < allKeys.length; keyIndex += 1) {
        const activeKey = allKeys[keyIndex];
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${activeKey}`;
        let shouldSwitchKey = false;

        for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

                const response = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(requestBody),
                    signal: controller.signal,
                });

                clearTimeout(timeoutId);

                if (!response.ok) {
                    const payload = (await response.json().catch(() => ({}))) as {
                        error?: { message?: string };
                    };
                    if (response.status === 429) {
                        if (keyIndex < allKeys.length - 1) {
                            shouldSwitchKey = true;
                            log.warn('Gemini quota reached, switching API key', {
                                route: '/api/ai/gemini',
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
                    throw new GeminiError(
                        `Gemini API error (${response.status}): ${payload.error?.message || response.statusText}`,
                        response.status === 429 ? 'rate_limit' : 'api_error'
                    );
                }

                const payload = (await response.json()) as {
                    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
                };
                const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;

                if (!text || !text.trim()) {
                    if (attempt < MAX_RETRIES) {
                        await new Promise((resolve) => setTimeout(resolve, 1000));
                        continue;
                    }
                    throw new GeminiError(
                        'Gemini returned empty response after all retries',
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
                        route: '/api/ai/gemini',
                        cleanTextLength: cleanText.length,
                        cleanTextPreview: cleanText.substring(0, 500),
                        extractError: errorDetails,
                    });

                    if (attempt < MAX_RETRIES) {
                        await new Promise((resolve) => setTimeout(resolve, 500));
                        continue;
                    }
                    throw new GeminiError('Invalid JSON in Gemini response', 'parse_error');
                }
            } catch (error) {
                const isAbort = error instanceof Error && error.name === 'AbortError';
                if (attempt < MAX_RETRIES && isAbort) {
                    continue;
                }
                if (attempt >= MAX_RETRIES) {
                    if (isAbort) {
                        throw new GeminiError('Gemini request timed out', 'timeout');
                    }
                    throw error;
                }
            }
        }

        if (shouldSwitchKey) {
            continue;
        }
    }

    throw new GeminiError('Failed to process Gemini response', 'api_error');
}
