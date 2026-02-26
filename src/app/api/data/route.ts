import { NextRequest } from 'next/server';
import { query, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireAdminManage } from './auth';
import { callGeminiWithRetries, GeminiError, getGeminiApiKey } from '../ai/gemini';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

type DataItem = {
    id: number;
    title: string;
    description: string;
    createdAt: string;
    updatedAt?: string;
};

const items: DataItem[] = [
    {
        id: 1,
        title: 'Sample Item 1',
        description: 'Description for item 1',
        createdAt: new Date().toISOString(),
    },
    {
        id: 2,
        title: 'Sample Item 2',
        description: 'Description for item 2',
        createdAt: new Date().toISOString(),
    },
];

let nextId = 3;

async function getOpenAIApiKey(): Promise<string | null> {
    const envKey = process.env.OPENAI_API_KEY?.trim();
    if (envKey) return envKey;

    try {
        const { rows } = await query<{ setting_value: string }>(
            "SELECT setting_value FROM site_settings WHERE setting_key = 'chatbot_config'"
        );
        if (rows[0]) {
            const config = JSON.parse(rows[0].setting_value) as { openaiApiKey?: string };
            if (config.openaiApiKey) return config.openaiApiKey.trim();
        }
    } catch {
        // Ignore DB config parsing issues.
    }

    return null;
}

async function generateDescriptionWithOpenAI(apiKey: string, title: string): Promise<string> {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: 'gpt-4o-mini',
            response_format: { type: 'json_object' },
            temperature: 0.3,
            max_tokens: 180,
            messages: [
                {
                    role: 'system',
                    content:
                        'Return only JSON object with key "description" for a short professional medical platform table description.',
                },
                {
                    role: 'user',
                    content: `Title: ${title}\nRules: max 180 characters, neutral professional tone, no markdown.`,
                },
            ],
        }),
    });

    if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as {
            error?: { message?: string };
        };
        const message = payload.error?.message || response.statusText;
        const err = new Error(`OpenAI error (${response.status}): ${message}`);
        (err as Error & { status?: number }).status = response.status;
        throw err;
    }

    const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
    };

    const content = payload.choices?.[0]?.message?.content;
    if (!content?.trim()) {
        throw new Error('OpenAI returned empty response');
    }

    const parsed = JSON.parse(content) as { description?: unknown };
    if (typeof parsed.description === 'string') {
        return parsed.description.trim();
    }

    return '';
}

export async function GET(request: NextRequest) {
    try {
        const pageRaw = Number.parseInt(request.nextUrl.searchParams.get('page') || '1', 10);
        const limitRaw = Number.parseInt(request.nextUrl.searchParams.get('limit') || '10', 10);
        const search = request.nextUrl.searchParams.get('search')?.trim().toLowerCase() || '';

        const page = Number.isNaN(pageRaw) || pageRaw < 1 ? 1 : pageRaw;
        const limit = Number.isNaN(limitRaw) || limitRaw < 1 ? 10 : limitRaw;

        const filtered =
            search.length > 0
                ? items.filter(
                      (item) =>
                          item.title.toLowerCase().includes(search) ||
                          item.description.toLowerCase().includes(search)
                  )
                : items;

        const startIndex = (page - 1) * limit;
        const paginated = filtered.slice(startIndex, startIndex + limit);

        return success(paginated, {
            pagination: {
                page,
                limit,
                total: filtered.length,
                totalPages: Math.ceil(filtered.length / limit),
            },
        });
    } catch (e) {
        log.error('Error fetching data items', {
            route: '/api/data',
            error: e,
        });
        return error('Failed to fetch data items', 500);
    }
}

export async function POST(request: NextRequest) {
    const auth = await requireAdminManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as {
            title?: string;
            description?: string;
            useGemini?: boolean;
            useAI?: boolean;
            aiProvider?: 'gemini' | 'openai';
        };
        const title = String(body.title ?? '').trim();
        const useAI = body.useGemini === true || body.useAI === true;
        const aiProvider = body.aiProvider === 'openai' ? 'openai' : 'gemini';

        if (!title) {
            return error('Title is required', 400);
        }

        let description = String(body.description ?? '').trim();

        if (useAI && !description) {
            if (aiProvider === 'openai') {
                const apiKey = await getOpenAIApiKey();
                if (!apiKey) {
                    return error('OpenAI API key not configured', 503);
                }

                try {
                    description = await generateDescriptionWithOpenAI(apiKey, title);
                } catch (openAIError) {
                    const message =
                        openAIError instanceof Error
                            ? openAIError.message
                            : 'Failed to generate description with OpenAI';
                    const status =
                        openAIError &&
                        typeof openAIError === 'object' &&
                        'status' in openAIError &&
                        typeof (openAIError as { status?: unknown }).status === 'number'
                            ? (openAIError as { status: number }).status
                            : 502;

                    if (status === 429) return error(message, 429);
                    return error(message, status >= 400 && status < 600 ? status : 502);
                }
            } else {
                const apiKey = await getGeminiApiKey();
                if (!apiKey) {
                    return error('Gemini API key not configured', 503);
                }

                try {
                    const prompt = `You are generating a short admin data-table description for a medical platform item.

Return ONLY valid JSON in this exact shape:
{
  "description": "..."
}

Rules:
1. Keep description concise (max 180 characters).
2. Keep tone neutral and professional.
3. Do not include markdown.

Title: ${title}`;

                    const aiResult = (await callGeminiWithRetries(apiKey, prompt, {
                        maxOutputTokens: 180,
                        temperature: 0.3,
                    })) as { description?: unknown };

                    if (typeof aiResult.description === 'string') {
                        description = aiResult.description.trim();
                    }
                } catch (geminiError) {
                    const message =
                        geminiError instanceof Error
                            ? geminiError.message
                            : 'Failed to generate description with Gemini';

                    if (geminiError instanceof GeminiError) {
                        if (geminiError.code === 'rate_limit') {
                            return error(message, 429);
                        }
                        if (geminiError.code === 'timeout') {
                            return error(message, 504);
                        }
                    }

                    return error(message, 502);
                }
            }
        }

        const newItem: DataItem = {
            id: nextId++,
            title,
            description,
            createdAt: new Date().toISOString(),
        };

        items.push(newItem);
        return Response.json({ success: true, data: newItem }, { status: 201 });
    } catch (e) {
        log.error('Error creating data item', {
            route: '/api/data',
            error: e,
        });
        return error('Failed to create data item', 500);
    }
}

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
