import { NextRequest } from 'next/server';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireAdminManage } from './auth';
import {
    callHuggingFaceWithRetries,
    HuggingFaceError,
    getHuggingFaceApiKey,
} from '../ai/huggingface';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { safeErrorMessage } from '@/server/utils/safeError';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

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

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminManage(request);
    if (!auth.allowed) return auth.response;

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

export const GET = withErrorHandling(GETHandler, { route: '/api/data' });

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as {
            title?: string;
            description?: string;
            useAI?: boolean;
            aiProvider?: 'huggingface';
        };
        const title = String(body.title ?? '').trim();
        const useAI = body.useAI === true;

        if (!title) {
            return error('Title is required', 400);
        }

        let description = String(body.description ?? '').trim();

        if (useAI && !description) {
            const apiKey = await getHuggingFaceApiKey();
            if (!apiKey) {
                return error('Hugging Face API key not configured', 503);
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

                const aiResult = (await callHuggingFaceWithRetries(apiKey, prompt, {
                    maxOutputTokens: 180,
                    temperature: 0.3,
                })) as { description?: unknown };

                if (typeof aiResult.description === 'string') {
                    description = aiResult.description.trim();
                }
            } catch (aiError) {
                const message = safeErrorMessage(
                    aiError,
                    'Failed to generate description with Hugging Face'
                );

                if (aiError instanceof HuggingFaceError) {
                    if (aiError.code === 'rate_limit') {
                        return error(message, 429);
                    }
                    if (aiError.code === 'timeout') {
                        return error(message, 504);
                    }
                }

                return error(message, 502);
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

export const POST = withErrorHandling(POSTHandler, { route: '/api/data' });

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
