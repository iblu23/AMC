import { query } from '@/db/drizzle';

const MAX_RETRIES = 2;
const TIMEOUT_MS = 30000;

export async function getGeminiApiKey(): Promise<string | null> {
    try {
        const { rows } = await query<{ setting_value: string }>(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'chatbot_config'"
        );
        if (rows[0]) {
            const config = JSON.parse(rows[0].setting_value) as { geminiApiKey?: string };
            if (config.geminiApiKey) return config.geminiApiKey.trim();
        }
    } catch {
        // Ignore DB config parsing issues and fallback to env.
    }

    const envKey = process.env.GEMINI_API_KEY?.trim();
    return envKey || null;
}

export async function callGeminiWithRetries(apiKey: string, prompt: string): Promise<unknown> {
    const model = 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const requestBody = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 2048,
            responseMimeType: 'application/json',
        },
    };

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
                if (response.status === 429 && attempt < MAX_RETRIES) {
                    const delay = Math.min(2000 * (attempt + 1), 6000);
                    await new Promise((resolve) => setTimeout(resolve, delay));
                    continue;
                }
                throw new Error(
                    `Gemini API error (${response.status}): ${payload.error?.message || response.statusText}`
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
                throw new Error('Gemini returned empty response after all retries');
            }

            const cleanText = text
                .replace(/```json\s*/g, '')
                .replace(/```\s*/g, '')
                .trim();

            try {
                return JSON.parse(cleanText) as unknown;
            } catch {
                if (attempt < MAX_RETRIES) {
                    await new Promise((resolve) => setTimeout(resolve, 500));
                    continue;
                }
                throw new Error('Invalid JSON in Gemini response');
            }
        } catch (error) {
            const isAbort = error instanceof Error && error.name === 'AbortError';
            if (attempt < MAX_RETRIES && isAbort) {
                continue;
            }
            if (attempt >= MAX_RETRIES) {
                throw error;
            }
        }
    }

    throw new Error('Failed to process Gemini response');
}
