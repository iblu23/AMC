import { NextRequest } from 'next/server';
import { success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireAdminManage } from './auth';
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
        const body = (await request.json()) as { title?: string; description?: string };
        const title = String(body.title ?? '').trim();

        if (!title) {
            return error('Title is required', 400);
        }

        const newItem: DataItem = {
            id: nextId++,
            title,
            description: String(body.description ?? ''),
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
